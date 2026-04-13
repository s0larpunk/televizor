"""
Migration script: Convert raw phone numbers to SHA-256 hashes in all tables.

Run this ONCE against your production database.

Usage:
    DATABASE_URL="postgresql://..." python migrate_phone_hashes.py

Set DRY_RUN=true to preview changes without committing.
"""

import os
import sys
import re
import logging

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy import text
from database import engine
from utils import hash_phone

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

DRY_RUN = os.getenv("DRY_RUN", "false").lower() == "true"
PHONE_PATTERN = re.compile(r'^\+\d{7,15}$')


def migrate():
    with engine.connect() as conn:
        # Disable FK checks for this migration
        conn.execute(text("SET session_replication_role = 'replica'"))

        # Step 1: Find raw phone users
        rows = conn.execute(text("SELECT phone FROM users")).fetchall()
        raw_phones = [r[0] for r in rows if PHONE_PATTERN.match(r[0] or '')]
        hashed_phones = [r[0] for r in rows if len(r[0] or '') == 64]

        logger.info(f"Found {len(raw_phones)} users with raw phone numbers")
        logger.info(f"Found {len(hashed_phones)} users already hashed")

        if not raw_phones:
            logger.info("Nothing to migrate.")
            return

        phone_map = {}
        for raw in raw_phones:
            h = hash_phone(raw)
            phone_map[raw] = h
            logger.info(f"  {raw[-4:]}... → {h[:12]}...")

        # Step 2: Check conflicts
        for raw, hashed in phone_map.items():
            exists = conn.execute(text("SELECT phone FROM users WHERE phone = :h"), {"h": hashed}).fetchone()
            if exists:
                raw_tier = conn.execute(text("SELECT tier FROM users WHERE phone = :p"), {"p": raw}).fetchone()[0]
                hashed_tier = conn.execute(text("SELECT tier FROM users WHERE phone = :p"), {"p": hashed}).fetchone()[0]
                logger.warning(f"  CONFLICT: raw ({raw[-4:]}..., tier={raw_tier}) and hashed ({hashed[:12]}..., tier={hashed_tier}) both exist")

        if DRY_RUN:
            logger.info("DRY_RUN — previewing only, no changes.")
            return

        # Step 3: Migrate feeds
        for raw, hashed in phone_map.items():
            result = conn.execute(text("UPDATE feeds SET user_id = :h WHERE user_id = :r"), {"h": hashed, "r": raw})
            if result.rowcount:
                logger.info(f"  Migrated {result.rowcount} feeds: {raw[-4:]}... → {hashed[:12]}...")

        # Step 4: Migrate user_sessions
        for raw, hashed in phone_map.items():
            # Check if hashed session already exists (to avoid unique constraint)
            existing = conn.execute(text(
                "SELECT id FROM user_sessions WHERE user_phone = :h"
            ), {"h": hashed}).fetchall()

            if existing:
                # Hashed sessions exist — just delete old raw ones
                result = conn.execute(text("DELETE FROM user_sessions WHERE user_phone = :r"), {"r": raw})
                if result.rowcount:
                    logger.info(f"  Deleted {result.rowcount} duplicate user_sessions for {raw[-4:]}... (hashed sessions exist)")
            else:
                result = conn.execute(text("UPDATE user_sessions SET user_phone = :h WHERE user_phone = :r"), {"h": hashed, "r": raw})
                if result.rowcount:
                    logger.info(f"  Migrated {result.rowcount} user_sessions: {raw[-4:]}... → {hashed[:12]}...")

        # Step 5: Migrate web_sessions
        for raw, hashed in phone_map.items():
            result = conn.execute(text("UPDATE web_sessions SET phone = :h WHERE phone = :r"), {"h": hashed, "r": raw})
            if result.rowcount:
                logger.info(f"  Migrated {result.rowcount} web_sessions: {raw[-4:]}... → {hashed[:12]}...")

        # Step 6: Handle user rows
        from user_manager import TIER_RANK
        import random, string

        for raw, hashed in phone_map.items():
            raw_user = conn.execute(text("SELECT * FROM users WHERE phone = :p"), {"p": raw}).mappings().fetchone()
            hashed_user = conn.execute(text("SELECT * FROM users WHERE phone = :p"), {"p": hashed}).mappings().fetchone()

            if not raw_user:
                continue

            if hashed_user:
                # Both exist — merge best data into hashed, delete raw
                logger.info(f"  Merging {raw[-4:]}... into {hashed[:12]}...")

                updates = {}
                if TIER_RANK.get(raw_user['tier'], 0) > TIER_RANK.get(hashed_user['tier'], 0):
                    updates['tier'] = raw_user['tier']
                    updates['expiry_date'] = raw_user['expiry_date']

                if raw_user['telegram_id'] and not hashed_user['telegram_id']:
                    updates['telegram_id'] = raw_user['telegram_id']

                if raw_user['stripe_customer_id'] and not hashed_user['stripe_customer_id']:
                    updates['stripe_customer_id'] = raw_user['stripe_customer_id']

                if updates:
                    set_clause = ', '.join(f"{k} = :{k}" for k in updates)
                    updates['p'] = hashed
                    conn.execute(text(f"UPDATE users SET {set_clause} WHERE phone = :p"), updates)

                # Delete raw user (no FKs point to it anymore)
                conn.execute(text("DELETE FROM users WHERE phone = :p"), {"p": raw})
                logger.info(f"  Deleted raw user {raw[-4:]}...")

            else:
                # Only raw exists — stash data, delete old, insert new
                logger.info(f"  Renaming user {raw[-4:]}... → {hashed[:12]}...")

                # Update referred_by on any users who were referred by this raw phone
                conn.execute(text("UPDATE users SET referred_by = :h WHERE referred_by = :r"), {"h": hashed, "r": raw})

                # Read all columns
                row = conn.execute(text("SELECT * FROM users WHERE phone = :r"), {"r": raw}).mappings().fetchone()
                # Delete old row first (avoids unique constraint on referral_code/telegram_id)
                conn.execute(text("DELETE FROM users WHERE phone = :r"), {"r": raw})
                # Insert new row with hashed phone
                conn.execute(text("""
                    INSERT INTO users (phone, telegram_id, tier, trial_start_date, expiry_date,
                        payment_method, stripe_customer_id, stripe_subscription_id,
                        last_processed_payment_id, pending_downgrade_tier, session_string,
                        created_at, referral_code, referred_by, referral_count)
                    VALUES (:phone, :telegram_id, :tier, :trial_start_date, :expiry_date,
                        :payment_method, :stripe_customer_id, :stripe_subscription_id,
                        :last_processed_payment_id, :pending_downgrade_tier, :session_string,
                        :created_at, :referral_code, :referred_by, :referral_count)
                """), {
                    "phone": hashed,
                    "telegram_id": row["telegram_id"],
                    "tier": row["tier"],
                    "trial_start_date": row["trial_start_date"],
                    "expiry_date": row["expiry_date"],
                    "payment_method": row["payment_method"],
                    "stripe_customer_id": row["stripe_customer_id"],
                    "stripe_subscription_id": row["stripe_subscription_id"],
                    "last_processed_payment_id": row["last_processed_payment_id"],
                    "pending_downgrade_tier": row["pending_downgrade_tier"],
                    "session_string": row["session_string"],
                    "created_at": row["created_at"],
                    "referral_code": row["referral_code"],
                    "referred_by": row["referred_by"],
                    "referral_count": row["referral_count"],
                })
                logger.info(f"  Replaced {raw[-4:]}... with {hashed[:12]}...")

        # Re-enable FK checks and commit
        conn.execute(text("SET session_replication_role = 'origin'"))
        conn.commit()
        logger.info("Migration committed successfully.")

        # Verify
        raw_remaining = conn.execute(text("SELECT count(*) FROM users WHERE phone ~ :pat"), {"pat": r'^\+'}).fetchone()[0]
        logger.info(f"Post-migration: {raw_remaining} users still have raw phone numbers")
        raw_feeds = conn.execute(text("SELECT count(*) FROM feeds WHERE user_id ~ :pat"), {"pat": r'^\+'}).fetchone()[0]
        logger.info(f"Post-migration: {raw_feeds} feeds still have raw phone user_ids")


if __name__ == "__main__":
    if DRY_RUN:
        logger.info("=== DRY RUN MODE ===")
    else:
        logger.info("=== LIVE MIGRATION ===")
        confirm = input("This will modify your database. Type 'yes' to continue: ")
        if confirm.lower() != 'yes':
            logger.info("Aborted.")
            sys.exit(0)

    migrate()
