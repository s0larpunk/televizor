import logging
from datetime import datetime, timedelta
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from database import SessionLocal
from sql_models import User, Feed, UserSession
from models import SubscriptionStatus, SubscriptionTier
import random
import string
from utils import encrypt_session, decrypt_session
from sql_models import AuditLog
import admin_notifier
from notify_helper import notify_change

logger = logging.getLogger(__name__)

TIER_RANK = {'free': 0, 'trial': 1, 'premium_basic': 2, 'premium_advanced': 3, 'premium': 3}

class UserManager:
    def __init__(self):
        pass

    def get_db(self):
        return SessionLocal()

    def get_subscription_status(self, phone: str, return_is_new: bool = False):
        """Get subscription status for a user. Optionally returns tuple (status, is_new_user)."""
        db = self.get_db()
        try:
            user = db.query(User).filter(User.phone == phone).first()
            is_new_user = False

            if not user:
                # Create new user — handle race where two requests create the same user
                logger.info(f"User {phone} not found in DB. Creating new user.")
                referral_code = self.generate_referral_code()
                try:
                    user = User(phone=phone, tier=SubscriptionTier.FREE, referral_code=referral_code)
                    db.add(user)
                    db.commit()
                    db.refresh(user)
                    is_new_user = True
                    admin_notifier.notify_signup(phone)
                except IntegrityError:
                    db.rollback()
                    user = db.query(User).filter(User.phone == phone).first()
                    is_new_user = False
            else:
                logger.debug(f"Found existing user {phone} in DB. Tier: {user.tier}, Expiry: {user.expiry_date}")

            is_expired = False
            trial_available = user.trial_start_date is None

            # Check for expiration and auto-downgrade (Lazy Expiration)
            if user.expiry_date and user.tier in [SubscriptionTier.TRIAL, SubscriptionTier.PREMIUM, SubscriptionTier.PREMIUM_BASIC, SubscriptionTier.PREMIUM_ADVANCED]:
                if datetime.utcnow() > user.expiry_date:
                    # Check if there's a pending downgrade to a different paid tier
                    if user.pending_downgrade_tier and user.pending_downgrade_tier != SubscriptionTier.FREE:
                        logger.info(f"User {phone} expired (Tier: {user.tier}, Expiry: {user.expiry_date}). Applying pending downgrade to {user.pending_downgrade_tier}.")
                        user.tier = user.pending_downgrade_tier
                        user.pending_downgrade_tier = None
                        # Keep expiry_date — user still has remaining time on the lower tier
                        # Actually, the subscription expired, so reset expiry
                        user.expiry_date = None
                    else:
                        logger.info(f"User {phone} expired (Tier: {user.tier}, Expiry: {user.expiry_date}). Downgrading to FREE.")
                        user.tier = SubscriptionTier.FREE
                        user.expiry_date = None
                        user.pending_downgrade_tier = None
                    db.commit()
                    db.refresh(user)
                    is_expired = False # No longer expired, just downgraded

            # Map legacy premium to advanced
            tier = user.tier
            if tier == SubscriptionTier.PREMIUM:
                tier = SubscriptionTier.PREMIUM_ADVANCED

            status = SubscriptionStatus(
                tier=tier,
                trial_start_date=user.trial_start_date.isoformat() if user.trial_start_date else None,
                expiry_date=user.expiry_date.isoformat() if user.expiry_date else None,
                is_expired=is_expired,
                trial_available=trial_available,
                telegram_id=user.telegram_id
            )

            if return_is_new:
                return status, is_new_user
            return status
        except IntegrityError:
            db.rollback()
            raise
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def update_telegram_id(self, phone: str, telegram_id: int) -> bool:
        """Update the Telegram ID for a user. Returns True if it was stored."""
        db = self.get_db()
        try:
            user = db.query(User).filter(User.phone == phone).first()
            if user:
                user.telegram_id = telegram_id
                db.commit()
                logger.info(f"Updated Telegram ID for {phone} to {telegram_id}")
                return True
            return False
        except Exception as e:
            logger.error(f"Error updating Telegram ID: {e}")
            db.rollback()
            return False
        finally:
            db.close()

    SESSION_PAUSED = "ERR_SESSION_EXPIRED"

    def set_feeds_paused(self, phone: str, paused: bool) -> int:
        """Mark (or clear) a user's feeds as paused because their Telegram session is gone.
        Feeds stay active and keep their settings; logging in again resumes them.
        Returns how many feeds changed."""
        db = self.get_db()
        try:
            q = db.query(Feed).filter(Feed.user_id == phone)
            if paused:
                # Only running feeds; keep the error of a feed that is already off (e.g. deleted destination).
                q = q.filter(Feed.active == True, (Feed.error.is_(None)) | (Feed.error != self.SESSION_PAUSED))
                n = q.update({Feed.error: self.SESSION_PAUSED}, synchronize_session=False)
            else:
                q = q.filter(Feed.error == self.SESSION_PAUSED)
                n = q.update({Feed.error: None}, synchronize_session=False)
            db.commit()
            if n:
                notify_change(f"feeds_paused:{phone}:{paused}")
            return n
        except Exception as e:
            logger.error(f"Error updating paused state for {phone[:8]}: {e}")
            db.rollback()
            return 0
        finally:
            db.close()

    def rekey_user(self, old_phone: str, new_phone: str) -> bool:
        """
        Move an account to a new phone hash after the user changed their Telegram
        number. Feeds, tier and referrals follow; the old Telegram session is
        dropped because the login that triggers this saves a fresh one.
        An empty account already created under the new number is replaced.
        """
        db = self.get_db()
        try:
            old = db.query(User).filter(User.phone == old_phone).with_for_update().first()
            if not old:
                return False

            existing = db.query(User).filter(User.phone == new_phone).first()
            if existing:
                if db.query(Feed).filter(Feed.user_id == new_phone).count():
                    logger.warning(
                        f"Not moving account {old_phone[:8]} to {new_phone[:8]}: "
                        f"both have feeds, needs a manual merge"
                    )
                    return False
                db.query(UserSession).filter(UserSession.user_phone == new_phone).delete(synchronize_session=False)
                db.query(User).filter(User.referred_by == new_phone).update({User.referred_by: None}, synchronize_session=False)
                db.delete(existing)
                db.flush()

            data = {c.name: getattr(old, c.name) for c in User.__table__.columns}
            data["phone"] = new_phone
            # Free the unique columns before the copy takes them over.
            old.referral_code = None
            old.telegram_id = None
            db.flush()
            db.add(User(**data))
            db.flush()

            db.query(Feed).filter(Feed.user_id == old_phone).update({Feed.user_id: new_phone}, synchronize_session=False)
            db.query(UserSession).filter(UserSession.user_phone == old_phone).delete(synchronize_session=False)
            db.query(User).filter(User.referred_by == old_phone).update({User.referred_by: new_phone}, synchronize_session=False)
            db.query(AuditLog).filter(AuditLog.user_phone == old_phone).update({AuditLog.user_phone: new_phone}, synchronize_session=False)
            db.delete(old)
            db.add(AuditLog(user_phone=new_phone, action="phone_changed", details={"from": old_phone[:8]}))
            db.commit()
            logger.info(f"Moved account {old_phone[:8]} to new phone {new_phone[:8]} (Telegram number change)")
            return True
        except Exception as e:
            logger.error(f"Error moving account {old_phone[:8]} to {new_phone[:8]}: {e}")
            db.rollback()
            return False
        finally:
            db.close()

    def start_trial(self, phone: str):
        """Initialize a 3-day trial for a user."""
        db = self.get_db()
        try:
            user = db.query(User).filter(User.phone == phone).first()
            if not user:
                raise Exception("User not found")

            if user.trial_start_date:
                raise Exception("Trial already activated for this account")

            user.tier = SubscriptionTier.TRIAL
            user.trial_start_date = datetime.utcnow()
            expiry = datetime.utcnow() + timedelta(days=3)
            user.expiry_date = expiry

            db.commit()
            # Audit log
            audit = AuditLog(
                user_phone=phone,
                action="trial_start",
                details={"expiry": expiry.isoformat()}
            )
            db.add(audit)
            db.commit()
            logger.info(f"Started trial for user {phone}")
            admin_notifier.notify_trial_started(phone, expiry)
            notify_change(f"tier:{phone}:trial")
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def link_telegram_id(self, phone: str, telegram_id: int):
        """Link a Telegram ID to a user's phone number."""
        db = self.get_db()
        try:
            user = db.query(User).filter(User.phone == phone).first()
            if user:
                user.telegram_id = telegram_id
                db.commit()
                logger.info(f"Linked Telegram ID {telegram_id} to user {phone}")
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def get_user_by_phone(self, phone: str) -> Optional[User]:
        """Get user by phone number."""
        db = self.get_db()
        try:
            user = db.query(User).filter(User.phone == phone).first()
            if user:
                db.expunge(user)
            return user
        finally:
            db.close()

    def save_session(self, phone: str, session_string: str, instance_id: str = "default"):
        """Save Telegram session string for a user."""
        db = self.get_db()
        try:
            from sql_models import UserSession
            session = db.query(UserSession).filter(
                UserSession.user_phone == phone,
                UserSession.instance_id == instance_id
            ).first()

            if session:
                session.session_string = encrypt_session(session_string)
                session.last_used_at = datetime.utcnow()
            else:
                try:
                    session = UserSession(
                        user_phone=phone,
                        session_string=encrypt_session(session_string),
                        instance_id=instance_id
                    )
                    db.add(session)
                    db.flush()
                except IntegrityError:
                    # Race: another request created it between our SELECT and INSERT
                    db.rollback()
                    session = db.query(UserSession).filter(
                        UserSession.user_phone == phone,
                        UserSession.instance_id == instance_id
                    ).first()
                    if session:
                        session.session_string = encrypt_session(session_string)
                        session.last_used_at = datetime.utcnow()

            db.commit()
            logger.info(f"Saved session string for user {phone} (instance: {instance_id})")
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def get_session(self, phone: str, instance_id: str = "default") -> Optional[str]:
        """Get Telegram session string for a user."""
        db = self.get_db()
        try:
            from sql_models import UserSession
            session = db.query(UserSession).filter(
                UserSession.user_phone == phone,
                UserSession.instance_id == instance_id
            ).first()

            if session:
                # Update last used
                session.last_used_at = datetime.utcnow()
                db.commit()
                return decrypt_session(session.session_string)

            # Fallback to legacy session_string in users table if not found in default instance
            if instance_id == "default":
                user = db.query(User).filter(User.phone == phone).first()
                if user and user.session_string:
                    return decrypt_session(user.session_string)

            return None
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def delete_session(self, phone: str, instance_id: str = "default"):
        """Delete a session."""
        db = self.get_db()
        try:
            from sql_models import UserSession
            db.query(UserSession).filter(
                UserSession.user_phone == phone,
                UserSession.instance_id == instance_id
            ).delete()
            db.commit()
            logger.info(f"Deleted session for user {phone} (instance: {instance_id})")
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def get_phone_by_telegram_id(self, telegram_id: int) -> Optional[str]:
        """Find phone number associated with a Telegram ID."""
        db = self.get_db()
        try:
            user = db.query(User).filter(User.telegram_id == telegram_id).first()
            return user.phone if user else None
        finally:
            db.close()

    def upgrade_to_premium(self, phone: str, payment_method: str = None, tier: str = SubscriptionTier.PREMIUM_ADVANCED, duration_days: int = 30, stripe_customer_id: str = None, stripe_subscription_id: str = None, payment_id: str = None):
        """Upgrade user to premium. payment_id is used for idempotency (e.g. Stripe session ID)."""
        db = self.get_db()
        try:
            user = db.query(User).filter(User.phone == phone).first()
            if user:
                # Idempotency check: skip if this payment was already processed
                if payment_id and user.last_processed_payment_id == payment_id:
                    logger.info(f"Payment {payment_id} already processed for {phone}. Skipping duplicate.")
                    return

                # Only upgrade tier if new tier is >= current tier (prevent downgrade)
                if TIER_RANK.get(tier, 0) >= TIER_RANK.get(user.tier, 0):
                    user.tier = tier
                # Extend expiry date
                now = datetime.utcnow()
                if user.expiry_date and user.expiry_date > now:
                    user.expiry_date += timedelta(days=duration_days)
                else:
                    user.expiry_date = now + timedelta(days=duration_days)

                if payment_method:
                    user.payment_method = payment_method

                if stripe_customer_id:
                    user.stripe_customer_id = stripe_customer_id
                if stripe_subscription_id:
                    user.stripe_subscription_id = stripe_subscription_id

                if payment_id:
                    user.last_processed_payment_id = payment_id

                db.commit()
                # Audit log
                audit = AuditLog(
                    user_phone=phone,
                    action="upgrade",
                    details={"tier": tier, "duration_days": duration_days, "payment_method": payment_method, "payment_id": payment_id}
                )
                db.add(audit)
                db.commit()
                logger.info(f"Upgraded user {phone} to premium via {payment_method or 'unknown'} for {duration_days} days. New expiry: {user.expiry_date}")
                db.refresh(user)
                logger.info(f"VERIFICATION - User {phone} expiry after commit/refresh: {user.expiry_date}")
                admin_notifier.notify_upgrade(
                    phone=phone,
                    tier=str(tier),
                    duration_days=duration_days,
                    method=payment_method,
                    telegram_id=user.telegram_id,
                )
                notify_change(f"tier:{phone}:{tier}")
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def downgrade_to_free(self, phone: str, feed_config_manager=None):
        """Downgrade user to free tier and handle feed restrictions."""
        db = self.get_db()
        try:
            user = db.query(User).filter(User.phone == phone).first()
            if user:
                user.tier = SubscriptionTier.FREE
                user.expiry_date = None
                db.commit()
                # Audit log
                audit = AuditLog(
                    user_phone=phone,
                    action="downgrade",
                    details={"to_tier": "free"}
                )
                db.add(audit)
                db.commit()
                logger.info(f"Downgraded user {phone} to free")
                admin_notifier.notify_downgrade(phone, to_tier="free")
                notify_change(f"tier:{phone}:free")

                # Handle feed restrictions
                if feed_config_manager:
                    try:
                        feeds = feed_config_manager.get_user_feeds(phone)
                        if not feeds:
                            return

                        def has_filters(feed):
                            if feed.filters:
                                f = feed.filters
                                if (f.keywords_include or f.keywords_exclude or
                                    f.has_image is not None or f.has_video is not None or
                                    f.max_messages_per_hour is not None or f.max_messages_per_day is not None):
                                    return True
                            if feed.source_filters and len(feed.source_filters) > 0:
                                return True
                            return False

                        # Deactivate all feeds with filters
                        for feed in feeds:
                            if feed.active and has_filters(feed):
                                feed_config_manager.update_feed(phone, feed.id, {
                                    "active": False,
                                    "error": "INACTIVE - Upgrade to Premium to use filters"
                                })

                        # Reload feeds
                        feeds = feed_config_manager.get_user_feeds(phone)
                        active_count = sum(1 for f in feeds if f.active)

                        if active_count == 0:
                            for feed in feeds:
                                if not has_filters(feed):
                                    feed_config_manager.update_feed(phone, feed.id, {
                                        "active": True,
                                        "error": None
                                    })
                                    break
                            else:
                                if feeds:
                                    feed_config_manager.update_feed(phone, feeds[0].id, {
                                        "active": False,
                                        "error": "INACTIVE - Remove filters or upgrade to Premium"
                                    })
                        elif active_count > 1:
                            first_active_found = False
                            for feed in feeds:
                                if feed.active:
                                    if not first_active_found:
                                        first_active_found = True
                                    else:
                                        feed_config_manager.update_feed(phone, feed.id, {"active": False})

                    except Exception as e:
                        logger.error(f"Error handling feeds during downgrade for {phone}: {e}")
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def calculate_upgrade_cost(self, phone: str, target_tier: str) -> dict:
        """
        Calculate the cost to upgrade from current tier to target tier.
        Returns a dict with amount, currency, and description.
        """
        db = self.get_db()
        try:
            user = db.query(User).filter(User.phone == phone).first()
            if not user:
                raise Exception("User not found")

            current_tier = user.tier

            if current_tier == target_tier:
                return {"amount": 0, "currency": "EUR", "description": "Already on this tier"}

            if current_tier == SubscriptionTier.PREMIUM_ADVANCED and target_tier == SubscriptionTier.PREMIUM_BASIC:
                return {"amount": 0, "currency": "EUR", "description": "Downgrade (no cost, scheduled)"}

            # Basic -> Advanced
            if current_tier == SubscriptionTier.PREMIUM_BASIC and target_tier == SubscriptionTier.PREMIUM_ADVANCED:
                now = datetime.utcnow()
                if not user.expiry_date or user.expiry_date <= now:
                    return {"amount": 3.00, "currency": "EUR", "description": "Full Price (Expired)"}

                remaining = user.expiry_date - now
                remaining_days = remaining.days

                import math
                remaining_months = math.ceil(remaining_days / 30.0)
                if remaining_months < 1: remaining_months = 1

                cost = remaining_months * 1.00

                return {
                    "amount": cost,
                    "currency": "EUR",
                    "description": f"Upgrade to Advanced ({remaining_months} Months Upgraded)",
                    "is_prorated": True,
                    "upgrade_type": "monthly_prorated"
                }

            return {"amount": 0, "currency": "EUR", "description": "Unknown upgrade path"}

        finally:
            db.close()

    def schedule_downgrade(self, phone: str, target_tier: str):
        """
        Schedule a downgrade to occur at the end of the current billing cycle.
        Sets pending_downgrade_tier so the lazy expiry check in get_subscription_status
        will downgrade to that tier instead of FREE when the subscription expires.
        """
        db = self.get_db()
        try:
            user = db.query(User).filter(User.phone == phone).first()
            if not user:
                raise Exception("User not found")

            user.pending_downgrade_tier = target_tier
            db.commit()
            logger.info(f"Scheduled downgrade for {phone} to {target_tier} at end of billing cycle")

            if user.stripe_subscription_id:
                return {"success": True, "message": f"Downgrade to {target_tier} scheduled at end of billing cycle (Stripe)"}

            return {"success": True, "message": f"Downgrade to {target_tier} scheduled at end of billing cycle"}

        except Exception:
            db.rollback()
            raise
        finally:
            db.close()


    def generate_referral_code(self, length=8):
        """Generate a unique referral code."""
        chars = string.ascii_uppercase + string.digits
        return ''.join(random.choice(chars) for _ in range(length))

    def apply_referral_bonus(self, phone: str, referrer_code: str):
        """Apply referral bonus to both users. Uses row locks to prevent double-application."""
        if not referrer_code:
            return

        db = self.get_db()
        try:
            # Lock both rows to prevent concurrent double-application
            user = db.query(User).filter(User.phone == phone).with_for_update().first()
            if not user:
                return

            # Prevent self-referral
            if user.referral_code == referrer_code:
                return

            referrer = db.query(User).filter(User.referral_code == referrer_code).with_for_update().first()
            if not referrer:
                return

            # Check if already referred and has active subscription
            if user.referred_by and user.tier != SubscriptionTier.FREE and user.expiry_date:
                logger.info(f"User {phone} already referred by {user.referred_by} and has active sub. Skipping.")
                return

            # Link users
            user.referred_by = referrer.phone

            # Atomic increment of referral count at SQL level to prevent lost updates
            db.query(User).filter(User.phone == referrer.phone).update(
                {User.referral_count: User.referral_count + 1}
            )

            # Award bonus (7 days premium)
            bonus_days = 7

            for u in [user, referrer]:
                if u.tier == SubscriptionTier.FREE:
                    u.tier = SubscriptionTier.PREMIUM_ADVANCED
                    u.expiry_date = datetime.utcnow() + timedelta(days=bonus_days)
                    u.trial_start_date = datetime.utcnow()
                else:
                    # User already has a paid tier — just extend expiry, don't change tier
                    if u.expiry_date:
                        u.expiry_date += timedelta(days=bonus_days)
                    else:
                        u.expiry_date = datetime.utcnow() + timedelta(days=bonus_days)

            db.commit()
            # Audit log
            audit = AuditLog(
                user_phone=phone,
                action="referral_bonus",
                details={"referrer_code": referrer_code, "bonus_days": bonus_days}
            )
            db.add(audit)
            db.commit()
            logger.info(f"Applied referral bonus: {referrer.phone} -> {user.phone}")
            admin_notifier.notify_referral_applied(
                referred_phone=user.phone,
                referrer_phone=referrer.phone,
                bonus_days=bonus_days,
            )

        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def get_referral_info(self, phone: str):
        """Get referral info for a user."""
        db = self.get_db()
        try:
            user = db.query(User).filter(User.phone == phone).first()
            if not user:
                return None

            # Ensure user has a code (migration support)
            if not user.referral_code:
                user.referral_code = self.generate_referral_code()
                db.commit()

            return {
                "referral_code": user.referral_code,
                "referral_count": user.referral_count or 0,
                "referred_by": user.referred_by
            }
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()
