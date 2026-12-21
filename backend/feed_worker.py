import asyncio
import hashlib
import json
import logging
import os
import re
from typing import Dict, Set, List, Optional
from datetime import datetime, timedelta
from telethon import TelegramClient, events, functions, types, utils
from telethon.tl.types import PeerChannel, PeerUser, PeerChat, MessageEntityTextUrl, MessageEntityUrl
from telethon.errors import SessionRevokedError, AuthKeyError, ChannelPrivateError, ChannelInvalidError, PeerIdInvalidError
from telegram_client import get_telegram_manager, _active_clients
from feed_manager import FeedConfigManager
from user_manager import UserManager
from models import SubscriptionTier
from sql_models import Feed
from database import SessionLocal
from redis_client import RateLimiter
import notify_helper
import admin_notifier
import config

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Redaction helper
def redact_phone(phone: str) -> str:
    """Redact phone number, showing only last 3 digits."""
    if not phone or len(phone) < 4:
        return "***"
    return f"***{phone[-3:]}"

class FeedWorker:
    """Background worker that listens to channels and queues messages for forwarding."""
    
    def __init__(self, feed_config_manager: FeedConfigManager):
        self.feed_config_manager = feed_config_manager
        self.user_manager = UserManager()
        self.active_handlers: Dict[str, Set] = {}  # user_id -> set of handler references
        self.user_clients: Dict[str, TelegramClient] = {}  # user_id -> client the handlers are attached to
        self.user_config_hashes: Dict[str, str] = {} # user_id -> config hash
        self.running = False
        self._change_event: Optional[asyncio.Event] = None
        self._listener_task: Optional[asyncio.Task] = None

    # Safety-net resync interval. Worker normally wakes on a NOTIFY from
    # Postgres LISTEN; this timeout ensures it still reconciles state if a
    # NOTIFY was missed (e.g. during a listener reconnect). Higher than the
    # old 10s poll because the common case is now event-driven.
    _RESYNC_TIMEOUT = 30.0

    async def start(self):
        """Start the feed worker."""
        self.running = True
        self._change_event = asyncio.Event()
        # Set the event once at boot so the first iteration syncs immediately
        # without waiting for either a NOTIFY or the timeout.
        self._change_event.set()
        self._listener_task = asyncio.create_task(
            notify_helper.listen_for_changes(self._change_event)
        )
        logger.info("Feed worker started")

        while self.running:
            try:
                await self._sync_feeds()
                # Wait for either a NOTIFY (instant) or the safety-net timeout.
                # Clear before waiting so we don't process the same notify twice.
                self._change_event.clear()
                try:
                    await asyncio.wait_for(
                        self._change_event.wait(),
                        timeout=self._RESYNC_TIMEOUT,
                    )
                except asyncio.TimeoutError:
                    pass  # periodic safety-net resync
            except Exception as e:
                logger.error(f"Error in feed worker: {e}")
                await asyncio.sleep(5)

    async def stop(self):
        """Stop the feed worker."""
        self.running = False
        if self._listener_task is not None:
            self._listener_task.cancel()
            try:
                await self._listener_task
            except (asyncio.CancelledError, Exception):
                pass
        logger.info("Feed worker stopped")
    
    @staticmethod
    def _canonical_state_hash(feeds: list, sub_status) -> str:
        """Deterministic hash of state that actually affects handler setup.

        Deliberately EXCLUDES:
            - feed.error  → volatile, gets set/cleared by forwarding errors,
              causing the worker to re-register handlers every loop and spam
              "Config changed" logs.
            - feed.name   → cosmetic, no effect on routing.
            - sub_status.expiry_date / trial_start_date → only is_expired
              matters for handler logic.

        Uses sorted JSON to be order-independent (Postgres JSONB does not
        preserve key order across queries).
        """
        state = {
            "tier": str(sub_status.tier),
            "expired": bool(sub_status.is_expired),
            "feeds": sorted(
                [
                    {
                        "id": f.id,
                        "active": bool(f.active),
                        "delay_enabled": bool(getattr(f, "delay_enabled", True)),
                        "src": sorted(f.source_channel_ids or []),
                        "dst": f.destination_channel_id,
                        "filters": f.filters.model_dump() if f.filters else None,
                        "source_filters": (
                            {
                                str(k): v.model_dump()
                                for k, v in sorted((f.source_filters or {}).items())
                            }
                        ),
                        "source_topics": {
                            str(k): sorted(v)
                            for k, v in sorted((getattr(f, "source_topics", None) or {}).items())
                        },
                    }
                    for f in feeds
                ],
                key=lambda x: x["id"] or "",
            ),
        }
        return hashlib.sha256(
            json.dumps(state, sort_keys=True, default=str).encode("utf-8")
        ).hexdigest()

    async def _sync_feeds(self):
        """Sync active feeds with current configuration."""
        active_feeds = self.feed_config_manager.get_all_active_feeds()

        # Group feeds by user
        feeds_by_user: Dict[str, list] = {}
        for user_id, feed in active_feeds:
            if user_id not in feeds_by_user:
                feeds_by_user[user_id] = []
            feeds_by_user[user_id].append(feed)

        # Users whose feeds are all paused have no working session; leave them alone
        # until a new login clears the flag (the teardown below drops their handlers).
        feeds_by_user = {
            u: fs for u, fs in feeds_by_user.items()
            if not all(getattr(f, "error", None) == UserManager.SESSION_PAUSED for f in fs)
        }

        # Set up handlers for each user
        for user_id, feeds in feeds_by_user.items():
            sub_status = self.user_manager.get_subscription_status(user_id)
            current_hash = self._canonical_state_hash(feeds, sub_status)

            if user_id not in self.active_handlers or self.user_config_hashes.get(user_id) != current_hash:
                logger.info(f"Config changed for user {redact_phone(user_id)}, refreshing handlers")
                await self._setup_user_handlers(user_id, feeds, sub_status)
                self.user_config_hashes[user_id] = current_hash

        # Handlers capture the feed list at setup, so users whose last feed was
        # deactivated, deleted or moved to another account must be torn down here.
        for user_id in list(self.active_handlers):
            if user_id not in feeds_by_user:
                logger.info(f"No active feeds for user {redact_phone(user_id)}, removing handlers")
                client = self.user_clients.pop(user_id, None)
                for handler in self.active_handlers.pop(user_id):
                    if client:
                        client.remove_event_handler(handler)
                self.user_config_hashes.pop(user_id, None)

    @staticmethod
    def _extract_topic_id(message) -> Optional[int]:
        """Return the forum-topic id of a message, or None if not in a forum.

        Telethon's MessageReplyHeader carries:
          - forum_topic: bool, set on every post inside a forum supergroup
          - reply_to_top_id: id of the topic root (present for replies inside
            a topic — the "deeper" thread case)
          - reply_to_msg_id: target message id; for a top-level post inside a
            topic this is the topic id itself.

        General topic in any forum has id=1 (Telegram convention).
        """
        reply_to = getattr(message, "reply_to", None)
        if reply_to is None:
            return None
        if not getattr(reply_to, "forum_topic", False):
            return None
        return (
            getattr(reply_to, "reply_to_top_id", None)
            or getattr(reply_to, "reply_to_msg_id", None)
        )

    @staticmethod
    def _has_constraints(filters) -> bool:
        """True if a filter config actually restricts anything. The dashboard saves an
        all-empty filter object on many feeds; treating that as a filter silently dropped
        every message for users without Premium Advanced."""
        if not filters:
            return False
        return bool(
            getattr(filters, "keywords_include", None) or getattr(filters, "keywords_exclude", None)
            or getattr(filters, "has_image", None) is not None or getattr(filters, "has_video", None) is not None
            or getattr(filters, "max_messages_per_hour", None) is not None
            or getattr(filters, "max_messages_per_day", None) is not None
        )

    FILTERS_NEED_ADVANCED = "ERR_FILTERS_NEED_ADVANCED"

    def _sync_filter_gate(self, feeds: list, is_advanced: bool) -> None:
        """Feeds with real filters forward nothing without Premium Advanced (the handler
        skips them). Say so on the feed instead of failing silently, and clear the flag
        once the user upgrades or removes the filters. Never overwrites other errors."""
        to_set, to_clear = [], []
        for feed in feeds:
            needs = self._has_constraints(feed.filters) or any(
                self._has_constraints(sf) for sf in (feed.source_filters or {}).values()
            )
            current = getattr(feed, "error", None)
            if needs and not is_advanced and not current:
                to_set.append(feed.id)
            elif current == self.FILTERS_NEED_ADVANCED and (is_advanced or not needs):
                to_clear.append(feed.id)
        if not (to_set or to_clear):
            return
        try:
            with SessionLocal() as db:
                if to_set:
                    db.query(Feed).filter(Feed.id.in_(to_set), Feed.error.is_(None)).update(
                        {"error": self.FILTERS_NEED_ADVANCED}, synchronize_session=False)
                if to_clear:
                    db.query(Feed).filter(Feed.id.in_(to_clear), Feed.error == self.FILTERS_NEED_ADVANCED).update(
                        {"error": None}, synchronize_session=False)
                db.commit()
            logger.info(f"Filter gate: flagged {to_set}, cleared {to_clear}")
        except Exception as e:
            logger.error(f"Failed to update filter-gate errors: {e}")

    def _check_filters(self, message, filters) -> bool:
        """Check if message passes filters. Returns True if allowed."""
        if not filters:
            return True
            
        text = message.text or ""
        
        # Keyword inclusion
        if filters.keywords_include:
            if not any(k.lower() in text.lower() for k in filters.keywords_include):
                return False
                
        # Keyword exclusion
        if filters.keywords_exclude:
            if any(k.lower() in text.lower() for k in filters.keywords_exclude):
                return False
        
        # Media checks
        if filters.has_image is not None:
            has_photo = bool(message.photo)
            if filters.has_image != has_photo:
                return False
                
        if filters.has_video is not None:
            has_video = bool(message.video or (message.document and message.document.mime_type.startswith('video/')))
            if filters.has_video != has_video:
                return False
                
        return True

    def _check_rate_limit(self, user_id: str, key: str, filters) -> bool:
        """Check rate limits using Redis. Returns True if allowed."""
        if not filters:
            return True
            
        return RateLimiter.check_rate_limit(
            user_id, 
            key, 
            max_hourly=filters.max_messages_per_hour, 
            max_daily=filters.max_messages_per_day
        )

    async def _wait_and_flush(self, key, callback):
        """Wait for a short duration and then flush the album."""
        try:
            await asyncio.sleep(2.0)
            await callback(key)
        except asyncio.CancelledError:
            pass
        except Exception as e:
            logger.error(f"Error in album flush timer: {e}")

    async def _pause_user(self, user_id: str, sub_status, reason: str):
        """The user's Telegram session is gone: mark their feeds paused so the dashboard
        says so, tell them once via the bot, and stop retrying until they log in again."""
        paused = self.user_manager.set_feeds_paused(user_id, True)
        if paused:
            logger.warning(f"Paused {paused} feed(s) for user {redact_phone(user_id)}: {reason}")
            await admin_notifier.notify_user_feeds_paused(sub_status.telegram_id)

    async def _setup_user_handlers(self, user_id: str, feeds: list, sub_status):
        """Set up message handlers for a user's feeds."""
        try:
            # Get the client for this user
            session_string = self.user_manager.get_session(user_id, instance_id=config.INSTANCE_ID)
            if not session_string:
                await self._pause_user(user_id, sub_status, "no stored session")
                return

            # Resolve correct manager ID (prefer Telegram ID if available to match main.py)
            manager_id = str(sub_status.telegram_id) if sub_status.telegram_id else user_id
            
            manager = get_telegram_manager(manager_id, session_string)
            
            # Check if authenticated
            if not await manager.is_authenticated():
                await self._pause_user(user_id, sub_status, "session no longer authorized")
                return
            
            client = await manager.initialize()
            
            if not client.is_connected():
                await client.connect()

            # Login never recorded the Telegram ID for many users (2FA path); it is
            # what lets a login on a changed phone number find the existing account.
            if not sub_status.telegram_id:
                me = await client.get_me()
                if self.user_manager.update_telegram_id(user_id, me.id):
                    # This client is now looked up by Telegram ID (here and in main.py).
                    # Re-register it so no second client opens on the same session.
                    _active_clients.pop(manager_id, None)
                    manager.user_id = str(me.id)
                    _active_clients[str(me.id)] = manager

            self.user_clients[user_id] = client

            # Remove ALL existing handlers
            try:
                for callback, event in client.list_event_handlers():
                    client.remove_event_handler(callback)
            except Exception as e:
                logger.warning(f"Error clearing handlers: {e}")
            
            if user_id in self.active_handlers:
                self.active_handlers[user_id].clear()
            
            # Handle Trial Expiry
            is_advanced = sub_status.tier in [SubscriptionTier.PREMIUM_ADVANCED, SubscriptionTier.PREMIUM, SubscriptionTier.TRIAL]
            self._sync_filter_gate(feeds, is_advanced)
            
            if sub_status.is_expired:
                # Find the one allowed feed (no filters)
                allowed_feed = None
                for feed in feeds:
                    if not feed.filters and not feed.source_filters: # Simple check for now
                        allowed_feed = feed
                        break
                
                if allowed_feed:
                    feeds = [allowed_feed]
                    logger.info(f"Trial expired for {redact_phone(user_id)}. Only allowing feed {allowed_feed.id}")
                else:
                    feeds = []
                    logger.info(f"Trial expired for {redact_phone(user_id)}. No allowed feeds found.")
                    return

            # Map source -> list of feeds
            source_to_feeds: Dict[int, list] = {}
            for feed in feeds:
                for source_id in feed.source_channel_ids:
                    if source_id not in source_to_feeds:
                        source_to_feeds[source_id] = []
                    source_to_feeds[source_id].append(feed)

            # CRITICAL: hydrate each source channel into Telethon's entity
            # cache. When a session is loaded from StringSession, the cache
            # starts empty and the update dispatcher silently drops events
            # for channels it does not recognise — even if the user IS a
            # member. Resolving the entity once subscribes the dispatcher.
            #
            # We try the raw positive ID first (matches what the frontend
            # stores) and fall back to the marked -100<id> form, which is
            # what Telethon uses internally for channels.
            # Collect unique destinations too — same hydration reasoning as
            # sources: with an empty entity cache, forward_messages against
            # an unresolved destination raises "invalid Peer" mid-forward
            # and the fallback path in _forward_message doesn't always
            # recover (especially for private groups or when the id shape
            # is ambiguous between user / channel).
            destination_ids = {feed.destination_channel_id for feed in feeds}

            async def _hydrate(entity_id, label):
                for candidate in (entity_id, int(f"-100{entity_id}") if entity_id > 0 else entity_id):
                    try:
                        await client.get_input_entity(candidate)
                        return True
                    except (ValueError, ChannelInvalidError, ChannelPrivateError):
                        continue
                    except Exception as e:
                        logger.debug(f"Resolve attempt failed for {candidate}: {e}")
                        continue
                # Last-ditch: refresh dialogs and try the raw id one more time.
                try:
                    await client.get_dialogs(limit=None)
                    await client.get_input_entity(entity_id)
                    return True
                except Exception as e:
                    logger.warning(
                        f"Could not resolve {label} {entity_id} "
                        f"for user {redact_phone(user_id)}: {e}. "
                        f"User likely is not a member."
                    )
                    return False

            for source_id in source_to_feeds.keys():
                await _hydrate(source_id, "source channel")

            for dest_id in destination_ids:
                await _hydrate(dest_id, "destination channel")

            # Replay any updates that arrived while disconnected. Without
            # this, messages sent between reconnects are silently lost.
            try:
                await client.catch_up()
            except Exception as e:
                logger.debug(f"catch_up failed for {redact_phone(user_id)}: {e}")

            # Album buffering: (source_id, grouped_id) -> { 'message_ids': set, 'timer': Task, 'feeds': list }
            pending_albums = {}

            async def flush_album(key):
                if key not in pending_albums:
                    return
                
                data = pending_albums.pop(key)
                source_id = key[0]
                message_ids = sorted(list(data['message_ids']))
                feeds_to_process = data['feeds']
                
                logger.info(f"Flushing album {key[1]} with {len(message_ids)} messages from {source_id}")
                
                # Group feeds by destination to avoid duplicate forwarding and handle errors for all feeds
                feeds_by_dest = {}
                for feed in feeds_to_process:
                    if feed.destination_channel_id not in feeds_by_dest:
                        feeds_by_dest[feed.destination_channel_id] = []
                    feeds_by_dest[feed.destination_channel_id].append(feed)
                
                for dest_id, feeds in feeds_by_dest.items():
                    try:
                        # Use first feed for config
                        feed = feeds[0]
                        feed_ids = [f.id for f in feeds]
                        
                        delay = 15 if getattr(feed, 'delay_enabled', True) else 0
                        asyncio.create_task(
                            self._forward_message(
                                client=client,
                                source_chat_id=source_id,
                                destination_channel_id=dest_id,
                                message_id=message_ids, # Pass list
                                delay_seconds=delay,
                                user_phone=user_id,
                                source_peer=data.get('source_peer'),
                                feed_ids=feed_ids
                            )
                        )
                    except Exception as e:
                        logger.error(f"Error flushing album to destination {dest_id}: {e}")

            # Register handler for new messages
            # We'll listen to ALL messages and filter inside to debug ID mismatches
            @client.on(events.NewMessage())
            async def handler(event):
                try:
                    # Debug logging for ALL messages
                    chat_id = event.chat_id
                    sender_id = event.sender_id
                    
                    # Try to get the peer ID in different formats
                    peer_id = utils.get_peer_id(event.message.peer_id)
                    normalized_id = utils.get_peer_id(event.message.peer_id, add_mark=False)
                    
                    # logger.info(f"DEBUG: Event received. ChatID: {chat_id}, PeerID: {peer_id}, Normalized: {normalized_id}")
                    
                    if normalized_id not in source_to_feeds:
                        return

                    source_channel_id = normalized_id
                    relevant_feeds = source_to_feeds.get(source_channel_id, [])
                    
                    if not relevant_feeds:
                        return
                    
                    # Log reception to debug "Got difference" and filtering
                    logger.info(f"Received message {event.message.id} from monitored channel {source_channel_id} (User: {redact_phone(user_id)})")
                    
                    # Check if this is part of an album
                    grouped_id = event.message.grouped_id
                    
                    # Extract forum-topic id once per event (None for non-forum channels).
                    topic_id = self._extract_topic_id(event.message)

                    # Filter feeds first
                    valid_feeds = []
                    for feed in relevant_feeds:
                        # 0. Topic whitelist (subchat selection). Available to
                        # all tiers — selecting topics doesn't gate on premium
                        # because it's a routing primitive, not a content
                        # filter. Empty/missing list = no filter.
                        allowed_topics = (
                            feed.source_topics.get(source_channel_id)
                            if getattr(feed, "source_topics", None) else None
                        )
                        if allowed_topics:
                            if topic_id is None or topic_id not in allowed_topics:
                                continue

                        # 1. Check Source Filters & Limits
                        source_filter = feed.source_filters.get(source_channel_id) if feed.source_filters else None
                        if self._has_constraints(source_filter):
                            if not is_advanced:
                                continue
                            if not self._check_filters(event.message, source_filter):
                                continue
                            if not self._check_rate_limit(user_id, f"source_{source_channel_id}", source_filter):
                                continue

                        # 2. Check Global Filters & Limits
                        if self._has_constraints(feed.filters):
                            if not is_advanced:
                                continue
                            if not self._check_filters(event.message, feed.filters):
                                continue
                            if not self._check_rate_limit(user_id, f"feed_{feed.id}", feed.filters):
                                continue

                        valid_feeds.append(feed)
                    
                    if not valid_feeds:
                        return

                    if grouped_id:
                        key = (source_channel_id, grouped_id)
                        if key not in pending_albums:
                            pending_albums[key] = {
                                'message_ids': set(),
                                'feeds': valid_feeds, # Assuming feeds are same for all msgs in album
                                'timer': None,
                                'source_peer': await event.get_input_chat()
                            }
                        
                        pending_albums[key]['message_ids'].add(event.message.id)
                        
                        # Debounce
                        if pending_albums[key]['timer']:
                            pending_albums[key]['timer'].cancel()
                        
                        # Wait 2 seconds for more messages
                        pending_albums[key]['timer'] = asyncio.create_task(
                            self._wait_and_flush(key, flush_album)
                        )
                    else:
                        # Single message
                        # Group feeds by destination
                        feeds_by_dest = {}
                        for feed in valid_feeds:
                            if feed.destination_channel_id not in feeds_by_dest:
                                feeds_by_dest[feed.destination_channel_id] = []
                            feeds_by_dest[feed.destination_channel_id].append(feed)

                        for dest_id, feeds in feeds_by_dest.items():
                            try:
                                feed = feeds[0]
                                feed_ids = [f.id for f in feeds]
                                
                                logger.info(f"Processing feeds {feed_ids} for message {event.message.id}")
                                delay = 15 if getattr(feed, 'delay_enabled', True) else 0
                                asyncio.create_task(
                                    self._forward_message(
                                        client=client,
                                        source_chat_id=source_channel_id,
                                        destination_channel_id=dest_id,
                                        message_id=event.message.id,
                                        delay_seconds=delay,
                                        user_phone=user_id, # Pass user_id for logging
                                        source_peer=await event.get_input_chat(),
                                        feed_ids=feed_ids
                                    )
                                )
                                logger.info(f"New message detected for channel {source_channel_id} of user {redact_phone(user_id)}. Forwarding to channel {dest_id}.")
                            except Exception as e:
                                logger.error(f"Error processing feeds for destination {dest_id}: {e}")
                            
                except Exception as e:
                    logger.error(f"Error in message handler: {e}")
            
            # Store handler reference
            if user_id not in self.active_handlers:
                self.active_handlers[user_id] = set()
            self.active_handlers[user_id].add(handler)
            
            # Start the client if not already running
            if not client.is_connected():
                await client.start()
            
            logger.info(f"Set up handlers for user {redact_phone(user_id)} with {len(feeds)} feeds")
            
        except (SessionRevokedError, AuthKeyError) as e:
            logger.error(f"Session revoked for user {redact_phone(user_id)}: {e}")
            admin_notifier.notify_error(
                category="telethon-session",
                summary="session revoked",
                detail=f"{type(e).__name__}: {e}",
                user_phone=user_id,
            )
            # Stop processing for this user
            if user_id in self.active_handlers:
                self.active_handlers[user_id].clear()
                del self.active_handlers[user_id]
            await self._pause_user(user_id, sub_status, "session revoked")
            # We could cleanup client here, but let's leave it to the main app or next retry
            # Actually, if we don't cleanup, it might keep trying with bad session?
            # But `_setup_user_handlers` is called when config changes.
            # If session is bad, we should probably stop trying until re-login.
            # For now, just logging is enough to prevent crash loop if we were crashing.
            # But we were catching Exception, so it wasn't crashing.
            # This specific catch just makes it explicit.
        except Exception as e:
            logger.error(f"Failed to setup handlers for user {redact_phone(user_id)}: {e}")


    async def _forward_message(self, client, source_chat_id: int, destination_channel_id: int, message_id: any, delay_seconds: int, user_phone: str = None, source_peer=None, feed_ids: List[str] = None):
        """
        Forward message using the existing client connection.
        """
        try:
            # Calculate schedule time if delay is requested
            schedule_date = None
            if delay_seconds > 0:
                schedule_date = datetime.utcnow() + timedelta(seconds=delay_seconds)
            
            # Resolve entity first to ensure we have the access hash
            try:
                destination_entity = await client.get_input_entity(destination_channel_id)
            except ValueError:
                # If it's a user ID, maybe we need to force fetch or it's 'me'
                logger.warning(f"Could not resolve entity {destination_channel_id} from cache. Refreshing dialogs...")
                try:
                    # Refresh dialogs to get latest access hashes
                    dialogs = await client.get_dialogs(limit=None)
                    
                    # Debug: Check if ID exists in dialogs
                    found = False
                    for d in dialogs:
                        if d.entity.id == destination_channel_id:
                            found = True
                            logger.info(f"DEBUG: Found {destination_channel_id} in dialogs. Type: {type(d.entity).__name__}")
                            break
                    if not found:
                        logger.warning(f"DEBUG: {destination_channel_id} NOT found in dialogs after refresh.")
                        
                    destination_entity = await client.get_input_entity(destination_channel_id)
                except Exception as fetch_err:
                    # If it failed and ID is positive, it might be a channel treated as user. Try PeerChannel.
                    if isinstance(destination_channel_id, int) and destination_channel_id > 0:
                        try:
                            logger.info(f"Retrying fetch for {destination_channel_id} as PeerChannel...")
                            destination_entity = await client.get_entity(PeerChannel(destination_channel_id))
                        except Exception as channel_err:
                            logger.error(f"Failed to fetch entity {destination_channel_id} as PeerChannel: {channel_err}")
                            raise fetch_err # Raise original error or channel_err
                    else:
                        logger.error(f"Failed to fetch entity {destination_channel_id}: {fetch_err}")
                        raise fetch_err

            # Verify identity. Log only the numeric Telegram ID to avoid
            # leaking usernames/first names into operator logs — that's
            # PII that does not belong in a forwarding trace.
            me = await client.get_me()
            logger.info(f"Forwarding as Telegram ID: {me.id}")

            try:
                await client.forward_messages(
                    entity=destination_entity,
                    messages=message_id,
                    from_peer=source_peer if source_peer else source_chat_id,
                    schedule=schedule_date
                )
            except PeerIdInvalidError:
                # A basic group upgraded to a supergroup keeps its old id in our DB,
                # and Telegram rejects it. Follow migrated_to once and persist the new id.
                if not isinstance(destination_entity, types.InputPeerChat):
                    raise
                chat = await client.get_entity(destination_entity)
                migrated_to = getattr(chat, 'migrated_to', None)
                if not isinstance(migrated_to, types.InputChannel):
                    raise
                new_id = migrated_to.channel_id
                logger.info(f"Destination {destination_channel_id} was upgraded to supergroup {new_id}; updating feeds {feed_ids}")
                if feed_ids:
                    with SessionLocal() as db:
                        db.query(Feed).filter(
                            Feed.id.in_(feed_ids),
                            Feed.destination_channel_id == destination_channel_id
                        ).update({"destination_channel_id": new_id}, synchronize_session=False)
                        db.commit()
                destination_entity = types.InputPeerChannel(new_id, migrated_to.access_hash)
                await client.forward_messages(
                    entity=destination_entity,
                    messages=message_id,
                    from_peer=source_peer if source_peer else source_chat_id,
                    schedule=schedule_date
                )

            msg_desc = f"messages {message_id}" if isinstance(message_id, list) else f"message {message_id}"
            
            if schedule_date:
                logger.info(f"Successfully scheduled {msg_desc} from {source_chat_id} to {destination_channel_id} for {schedule_date}")
            else:
                logger.info(f"Successfully forwarded {msg_desc} from {source_chat_id} to {destination_channel_id}")
                
        except (ChannelPrivateError, ChannelInvalidError, ValueError) as e:
            # Telethon raises a bare ValueError("Request was unsuccessful N time(s)") when its
            # retries on flood waits, slow mode or Telegram server errors run out. That is
            # transient, not a deleted channel: drop this message but keep the feed running.
            if isinstance(e, ValueError) and str(e).startswith("Request was unsuccessful"):
                logger.warning(f"Forward to {destination_channel_id} failed after retries, message {message_id} dropped: {e}")
                return
            # Handle deleted/inaccessible destination channel
            error_msg = f"Destination channel {destination_channel_id} inaccessible: {e}"
            logger.error(error_msg)
            
            if feed_ids:
                logger.info(f"Marking feeds {feed_ids} with error ERR_DESTINATION_DELETED")
                try:
                    with SessionLocal() as db:
                        db.query(Feed).filter(
                            Feed.id.in_(feed_ids),
                            Feed.destination_channel_id == destination_channel_id
                        ).update(
                            {"error": "ERR_DESTINATION_DELETED", "active": False},
                            synchronize_session=False
                        )
                        db.commit()
                except Exception as db_err:
                    logger.error(f"Failed to update feed error status: {db_err}")

        except PeerIdInvalidError as e:
            # Destination resolves but Telegram refuses it (left the group, group gone, etc.).
            # Feed stays active; re-picking the destination in the dashboard clears the error.
            logger.error(f"Destination {destination_channel_id} rejected by Telegram: {e}")
            if feed_ids:
                try:
                    with SessionLocal() as db:
                        db.query(Feed).filter(
                            Feed.id.in_(feed_ids),
                            Feed.destination_channel_id == destination_channel_id
                        ).update({"error": "ERR_DESTINATION_UNREACHABLE"}, synchronize_session=False)
                        db.commit()
                except Exception as db_err:
                    logger.error(f"Failed to update feed error status: {db_err}")

        except Exception as e:
            logger.error(f"Failed to forward message to {destination_channel_id}: {e}")


# Global worker instance
_worker: FeedWorker = None

async def start_feed_worker():
    """Start the global feed worker."""
    global _worker
    if _worker is None:
        feed_config_manager = FeedConfigManager()
        _worker = FeedWorker(feed_config_manager)
    
    await _worker.start()

async def stop_feed_worker():
    """Stop the global feed worker."""
    global _worker
    if _worker:
        await _worker.stop()
