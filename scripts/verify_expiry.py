import sys
import os
from datetime import datetime, timedelta

# Add backend to sys.path
sys.path.append(os.path.join(os.getcwd(), 'backend'))

from user_manager import UserManager
from database import SessionLocal, engine, Base
from sql_models import User
from models import SubscriptionTier

# Create tables if they don't exist
Base.metadata.create_all(bind=engine)

def verify_expiry():
    db = SessionLocal()
    phone = "+99900000000"
    try:
        # Cleanup
        db.query(User).filter(User.phone == phone).delete()
        db.commit()

        # Create expired user
        user = User(
            phone=phone,
            tier=SubscriptionTier.TRIAL,
            trial_start_date=datetime.utcnow() - timedelta(days=5),
            expiry_date=datetime.utcnow() - timedelta(days=1)
        )
        db.add(user)
        db.commit()
        
        print(f"Created expired user: {phone}, Tier: {user.tier}, Expiry: {user.expiry_date}")

        # Check status (trigger lazy update)
        manager = UserManager()
        status = manager.get_subscription_status(phone)
        
        print(f"Status after check: Tier={status.tier}, Expiry={status.expiry_date}")

        # Verify DB state
        db.refresh(user)
        print(f"DB State: Tier={user.tier}, Expiry={user.expiry_date}")

        if user.tier == SubscriptionTier.FREE and user.expiry_date is None:
            print("SUCCESS: User downgraded to FREE")
        else:
            print("FAILURE: User not downgraded")
            exit(1)

    finally:
        # Cleanup
        db.query(User).filter(User.phone == phone).delete()
        db.commit()
        db.close()

if __name__ == "__main__":
    verify_expiry()
