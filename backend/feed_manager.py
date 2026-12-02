import uuid
from typing import List, Optional, Dict
from sqlalchemy.orm import Session
from database import SessionLocal
from sql_models import Feed
from models import FeedConfig, FilterConfig, SubscriptionTier
from notify_helper import notify_change

class FeedConfigManager:
    """Manages feed configurations (persistence via SQL)."""

    def __init__(self, config_file=None):
        # config_file arg kept for compatibility but unused
        pass

    def get_db(self):
        return SessionLocal()

    def _to_pydantic(self, feed_model: Feed) -> FeedConfig:
        """Convert SQL model to Pydantic model."""
        filters = None
        if feed_model.filters:
            filters = FilterConfig(**feed_model.filters)

        source_filters = {}
        if feed_model.source_filters:
            for k, v in feed_model.source_filters.items():
                source_filters[int(k)] = FilterConfig(**v)

        # source_topics may be None on legacy rows that predate forum
        # support — treat as empty (forward all topics).
        source_topics: Dict[int, list] = {}
        raw_topics = getattr(feed_model, "source_topics", None)
        if raw_topics:
            for k, v in raw_topics.items():
                # Only keep non-empty whitelists; an empty list is the
                # same as "no filter" so we drop it to keep the shape clean.
                if v:
                    source_topics[int(k)] = [int(x) for x in v]

        return FeedConfig(
            id=feed_model.id,
            name=feed_model.name,
            source_channel_ids=feed_model.source_channel_ids,
            destination_channel_id=feed_model.destination_channel_id,
            active=feed_model.active,
            delay_enabled=feed_model.delay_enabled,
            filters=filters,
            source_filters=source_filters,
            source_topics=source_topics,
            error=feed_model.error
        )

    def get_user_feeds(self, user_id: str) -> List[FeedConfig]:
        """Get all feeds for a user."""
        db = self.get_db()
        try:
            feeds = db.query(Feed).filter(Feed.user_id == user_id).all()
            return [self._to_pydantic(f) for f in feeds]
        finally:
            db.close()

    def get_feed(self, user_id: str, feed_id: str) -> Optional[FeedConfig]:
        """Get a specific feed."""
        db = self.get_db()
        try:
            feed = db.query(Feed).filter(Feed.user_id == user_id, Feed.id == feed_id).first()
            return self._to_pydantic(feed) if feed else None
        finally:
            db.close()

    def create_feed(self, user_id: str, feed: FeedConfig, tier: str = SubscriptionTier.FREE) -> FeedConfig:
        """Create a new feed. Atomically enforces tier limits within a single transaction."""
        from sql_models import User

        db = self.get_db()
        try:
            # Lock the user row to serialize feed creation per user
            user = db.query(User).filter(User.phone == user_id).with_for_update().first()
            if not user:
                raise ValueError("User not found")

            # Count existing active feeds for tier-limit enforcement
            existing_feeds = db.query(Feed).filter(Feed.user_id == user_id).all()
            active_count = sum(1 for f in existing_feeds if f.active)

            is_premium = tier in [
                SubscriptionTier.PREMIUM, SubscriptionTier.PREMIUM_BASIC,
                SubscriptionTier.PREMIUM_ADVANCED, SubscriptionTier.TRIAL
            ]

            # Enforce free-tier limit: only 1 active feed
            if not is_premium and active_count >= 1:
                feed.active = False
                feed.error = "Free tier limit - Upgrade to activate"

            # Enforce filter restrictions
            has_filters = False
            if feed.filters:
                f = feed.filters
                if (f.keywords_include or f.keywords_exclude or
                    f.has_image is not None or f.has_video is not None or
                    f.max_messages_per_hour is not None or f.max_messages_per_day is not None):
                    has_filters = True

            if feed.source_filters and len(feed.source_filters) > 0:
                has_filters = True

            if has_filters and tier not in [SubscriptionTier.PREMIUM_ADVANCED, SubscriptionTier.TRIAL]:
                raise ValueError("Filters are an Advanced Premium feature.")

            if not feed.id:
                feed.id = str(uuid.uuid4())

            # Convert Pydantic models to dicts for JSON columns
            filters_dict = feed.filters.model_dump() if feed.filters else None
            source_filters_dict = {str(k): v.model_dump() for k, v in feed.source_filters.items()} if feed.source_filters else None
            # JSON columns store keys as strings; coerce here so reads round-trip cleanly.
            source_topics_dict = (
                {str(k): list(v) for k, v in feed.source_topics.items() if v}
                if getattr(feed, "source_topics", None) else None
            )

            db_feed = Feed(
                id=feed.id,
                user_id=user_id,
                name=feed.name,
                source_channel_ids=feed.source_channel_ids,
                destination_channel_id=feed.destination_channel_id,
                active=feed.active,
                delay_enabled=feed.delay_enabled,
                filters=filters_dict,
                source_filters=source_filters_dict,
                source_topics=source_topics_dict,
                error=feed.error
            )
            db.add(db_feed)
            db.commit()
            db.refresh(db_feed)
            result = self._to_pydantic(db_feed)
            notify_change(f"create:{user_id}:{db_feed.id}")
            return result
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def update_feed(self, user_id: str, feed_id: str, updates: Dict) -> Optional[FeedConfig]:
        """Update a feed."""
        db = self.get_db()
        try:
            feed = db.query(Feed).filter(Feed.user_id == user_id, Feed.id == feed_id).first()
            if not feed:
                return None

            for key, value in updates.items():
                if hasattr(feed, key):
                    # Handle special JSON fields
                    if key == 'filters':
                         if value is None:
                             setattr(feed, key, None)
                         else:
                             setattr(feed, key, value.model_dump() if hasattr(value, 'model_dump') else value)
                    elif key == 'source_filters':
                         if value is None:
                             setattr(feed, key, None)
                         else:
                             val_to_store = {}
                             for k, v in value.items():
                                 val_to_store[str(k)] = v.model_dump() if hasattr(v, 'model_dump') else v
                             setattr(feed, key, val_to_store)
                    elif key == 'source_topics':
                         if not value:
                             setattr(feed, key, None)
                         else:
                             # JSON columns: stringify keys, drop empty whitelists.
                             cleaned = {
                                 str(k): [int(x) for x in v]
                                 for k, v in value.items()
                                 if v
                             }
                             setattr(feed, key, cleaned or None)
                    else:
                        setattr(feed, key, value)

            # Destination errors are tied to the old destination; a new pick starts clean.
            if updates.get('destination_channel_id') is not None:
                feed.error = None

            db.commit()
            db.refresh(feed)
            result = self._to_pydantic(feed)
            notify_change(f"update:{user_id}:{feed_id}")
            return result
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def delete_feed(self, user_id: str, feed_id: str) -> bool:
        """Delete a feed."""
        db = self.get_db()
        try:
            feed = db.query(Feed).filter(Feed.user_id == user_id, Feed.id == feed_id).first()
            if not feed:
                return False

            db.delete(feed)
            db.commit()
            notify_change(f"delete:{user_id}:{feed_id}")
            return True
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    def get_all_active_feeds(self) -> List[tuple[str, FeedConfig]]:
        """Get all active feeds across all users (for background worker)."""
        db = self.get_db()
        try:
            feeds = db.query(Feed).filter(Feed.active == True).all()
            return [(f.user_id, self._to_pydantic(f)) for f in feeds]
        finally:
            db.close()
