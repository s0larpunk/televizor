import sys
import os
# Add backend to path so we can import utils and models
sys.path.append(os.path.join(os.path.dirname(__file__), "../backend"))

import logging
from sqlalchemy import create_engine, text, inspect
from sqlalchemy.orm import sessionmaker
from utils import hash_phone

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Config
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./telegram_feed.db")
if "sqlite" in DATABASE_URL and "/./" in DATABASE_URL:
    # Fix relative path for script execution
    db_path = os.path.join(os.path.dirname(__file__), "../telegram_feed.db")
    DATABASE_URL = f"sqlite:///{os.path.abspath(db_path)}"

logger.info(f"Connecting to {DATABASE_URL}")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def migrate():
    session = SessionLocal()
    try:
        # 1. Drop MessageLog table
        logger.info("Dropping MessageLog table...")
        try:
            session.execute(text("DROP TABLE IF EXISTS message_logs"))
            session.commit()
            logger.info("✓ MessageLog table dropped")
        except Exception as e:
            logger.error(f"Error dropping message_logs: {e}")
            session.rollback()

        # 2. Hash User Phones
        # Since we can't easily update PKs with generic SQL in all DBs (and SQLite specifically blocks FK updates unless configured),
        # we will use a workaround: 
        # Actually, standard UPDATE CASCADE should work if configured, but SQLAlchemy models might not enforce it on DDL level for SQLite.
        # But here we are using raw SQL or generic logic.
        
        # Strategy:
        # Read all users.
        # For each user, if phone is not hashed (len != 64 hex chars? or just naive check):
        #   Calculated hash.
        #   Create NEW User with hash.
        #   Update all FKs (Feeds, UserSessions) to point to new User.
        #   Delete old User.
        
        # Get all users
        result = session.execute(text("SELECT phone FROM users"))
        users = [row[0] for row in result]
        
        logger.info(f"Found {len(users)} users to check")
        
        for phone in users:
            if len(phone) == 64 and all(c in '0123456789abcdef' for c in phone):
                logger.info(f"User {phone[:8]}... seems already hashed. Skipping.")
                continue
            
            hashed = hash_phone(phone)
            logger.info(f"Migrating user {phone} -> {hashed[:8]}...")
            
            # Check if hashed user already exists (partial migration?)
            exists = session.execute(text("SELECT 1 FROM users WHERE phone = :p"), {"p": hashed}).fetchone()
            
            if not exists:
                # Create duplicate user with new ID
                # We copy all columns.
                # Assuming columns: phone, telegram_id, tier, trial_start_date, expiry_date, payment_method, 
                # stripe_customer_id, stripe_subscription_id, session_string, created_at, referral_code, 
                # referred_by, referral_count
                
                # It's safer to just UPDATE if foreign keys allow cascading.
                # Let's try UPDATE first. If it fails, we know we have a problem.
                # SQLite enables FK support via PRAGMA foreign_keys = ON usually, but SQLAlchemy engine might not set it by default for generic usage?
                # Actually, UPDATE is better if it works.
                
                try:
                    # Disable FK checks temporarily for SQLite
                    if "sqlite" in DATABASE_URL:
                        session.execute(text("PRAGMA foreign_keys=OFF"))
                    
                    # Update User
                    session.execute(text("UPDATE users SET phone = :h WHERE phone = :p"), {"h": hashed, "p": phone})
                    
                    # Update Feeds
                    session.execute(text("UPDATE feeds SET user_id = :h WHERE user_id = :p"), {"h": hashed, "p": phone})
                    
                    # Update UserSessions
                    session.execute(text("UPDATE user_sessions SET user_phone = :h WHERE user_phone = :p"), {"h": hashed, "p": phone})
                    
                    # Update Referred By (self-referential)
                    session.execute(text("UPDATE users SET referred_by = :h WHERE referred_by = :p"), {"h": hashed, "p": phone})
                    
                    # Update WebSessions (logic logic uses phone)
                    session.execute(text("UPDATE web_sessions SET phone = :h WHERE phone = :p"), {"h": hashed, "p": phone})

                    if "sqlite" in DATABASE_URL:
                        session.execute(text("PRAGMA foreign_keys=ON"))
                        
                    session.commit()
                    logger.info("✓ Migrated.")
                except Exception as e:
                    logger.error(f"Failed to migrate user {phone}: {e}")
                    session.rollback()
            else:
                logger.warning(f"Target hash {hashed[:8]} already exists. Skipping merge logic for now.")
        
        session.commit()
        logger.info("Migration complete.")
        
    except Exception as e:
        logger.error(f"Migration failed: {e}")
    finally:
        session.close()

if __name__ == "__main__":
    migrate()
