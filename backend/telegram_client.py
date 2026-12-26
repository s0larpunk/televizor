from telethon import TelegramClient
from telethon.errors import SessionPasswordNeededError
from telethon.tl.functions.channels import CreateChannelRequest
from telethon.tl.types import Channel, ChatPhotoEmpty, UserProfilePhotoEmpty
from telethon.sessions import StringSession
from typing import Optional, List, Dict
import asyncio
import hmac
import secrets
from pathlib import Path
import config
import logging

logger = logging.getLogger(__name__)

# Login codes for an already-saved Telegram session. The hash is public (it goes
# back to the browser); the code itself is only delivered inside Telegram.
_local_login_codes: Dict[str, str] = {}


def _classify_code_type(sent_type) -> str:
    """Map Telethon SentCodeType to a simple string for the frontend.
    Uses class name matching to avoid import issues across Telethon versions.
    """
    name = type(sent_type).__name__.lower()
    if "sms" in name:
        return "sms"
    if "flashcall" in name or "missedcall" in name:
        return "missed_call"
    if "call" in name:
        return "call"
    # SentCodeTypeApp or unknown → default
    return "app"


class TelegramManager:
    """Manages Telegram client sessions and operations."""
    
    def __init__(self, user_id: str, session_string: str = None):
        self.user_id = user_id
        self.session_string = session_string
        self.client: Optional[TelegramClient] = None
        self._is_connected = False
        
    async def initialize(self) -> TelegramClient:
        """Initialize the Telegram client."""
        if not self.client:
            logger.info(f"Initializing TelegramClient for user {self.user_id}")
            # Use StringSession if available, otherwise create new one
            # Note: session_string is passed from outside, which comes from DB via user_manager.get_session(..., instance_id)
            session = StringSession(self.session_string) if self.session_string else StringSession()
            
            # Shown in the user's Telegram Settings > Devices; the library default
            # looks like an unknown client, which reads as a hijack.
            self.client = TelegramClient(
                session,
                config.TELEGRAM_API_ID,
                config.TELEGRAM_API_HASH,
                device_model="Televizor",
                system_version="televizor.click",
                app_version="1.0",
            )
        return self.client
    
    async def ensure_connected(self):
        """Ensure the client is connected."""
        await self.initialize()
        if not self.client.is_connected():
            await self.client.connect()

    async def send_code(self, phone: str) -> Dict[str, any]:
        """Send authentication code to phone number."""
        logger.info(f"Connecting to Telegram for ***{phone[-3:]}...")
        await self.ensure_connected()
        
        if await self.is_authenticated():
            # A saved Telegram session proves the server has logged in before,
            # not that this HTTP caller owns the phone. Send a fresh code to
            # Saved Messages and keep the web session logged out until they
            # type it.
            code = f"{secrets.randbelow(1_000_000):06d}"
            phone_code_hash = secrets.token_urlsafe(24)
            await self.client.send_message("me", f"Televizor login code: {code}")
            _local_login_codes[phone_code_hash] = code
            logger.info(f"User ***{phone[-3:]} already has a Telegram session; sent a login code to Saved Messages.")
            return {
                "phone_code_hash": phone_code_hash,
                "phone": phone,
                "is_authenticated": False,
                "code_type": "app",
            }
        
        try:
            logger.info(f"Sending code request to ***{phone[-3:]}...")
            result = await self.client.send_code_request(phone)
            logger.info(f"Code sent successfully. Hash: {result.phone_code_hash}")
        except ConnectionError:
            logger.warning("Connection error, retrying...")
            await self.client.disconnect()
            await self.client.connect()
            result = await self.client.send_code_request(phone)
            logger.info(f"Code sent successfully after retry. Hash: {result.phone_code_hash}")

        code_type = _classify_code_type(result.type)
        logger.info(
            f"Code delivery: type={result.type.__class__.__name__}, "
            f"classified={code_type}, "
            f"next_type={getattr(result, 'next_type', None)}, "
            f"timeout={getattr(result, 'timeout', None)}"
        )

        return {
            "phone_code_hash": result.phone_code_hash,
            "phone": phone,
            "is_authenticated": False,
            "code_type": code_type,
        }
    
    async def verify_code(self, phone: str, code: str, phone_code_hash: str) -> bool:
        """Verify the authentication code."""
        await self.ensure_connected()
        expected = _local_login_codes.get(phone_code_hash)
        if expected is not None:
            try:
                match = hmac.compare_digest(expected, code)
            except Exception:
                match = False
            if not match or not await self.is_authenticated():
                raise Exception("Verification failed: invalid code")
            _local_login_codes.pop(phone_code_hash, None)
            self._is_connected = True
            return True
        try:
            await self.client.sign_in(phone, code, phone_code_hash=phone_code_hash)
            self._is_connected = True
            return True
        except SessionPasswordNeededError:
            # 2FA is enabled, need password
            raise Exception("2FA_REQUIRED")
        except Exception as e:
            raise Exception(f"Verification failed: {str(e)}")
    
    async def verify_password(self, password: str) -> bool:
        """Verify 2FA password if required."""
        await self.ensure_connected()
        try:
            await self.client.sign_in(password=password)
            self._is_connected = True
            return True
        except Exception as e:
            raise Exception(f"Password verification failed: {str(e)}")
    
    async def get_session_string(self) -> str:
        """Get the current session string."""
        if not self.client:
            return None
        return StringSession.save(self.client.session)

    async def is_authenticated(self) -> bool:
        """Check if user is authenticated."""
        if not self.client:
            await self.initialize()
        
        if not self.client.is_connected():
            await self.client.connect()
        
        is_auth = await self.client.is_user_authorized()
        logger.info(f"Checking auth for {self.user_id}. Connected: {self.client.is_connected()}. Authorized: {is_auth}")
        return is_auth
    
    async def get_channels(self) -> List[Dict[str, any]]:
        """Get list of channels/groups the user has joined."""
        if not await self.is_authenticated():
            raise Exception("Not authenticated")
        
        dialogs = await self.client.get_dialogs()
        channels = []
        
        from telethon.tl.types import Channel, Chat
        
        for dialog in dialogs:
            entity = dialog.entity
            # Include channels, supergroups, and groups
            if isinstance(entity, Channel) or isinstance(entity, Chat):
                # Check if photo exists and is not empty
                has_photo = hasattr(entity, 'photo') and entity.photo is not None and not isinstance(entity.photo, ChatPhotoEmpty) and not isinstance(entity.photo, UserProfilePhotoEmpty)
                
                channels.append({
                    "id": entity.id,
                    "title": entity.title,
                    "username": getattr(entity, 'username', None),
                    "type": "channel" if getattr(entity, 'broadcast', False) else "group",
                    "member_count": getattr(entity, 'participants_count', None),
                    "has_photo": has_photo
                })
                # Debug logging
                # logger.info(f"Channel {entity.title} -> ID: {entity.id}")
        
        return channels
    
    async def create_channel(self, title: str, about: str = "") -> Dict[str, any]:
        """Create a new private channel."""
        if not await self.is_authenticated():
            raise Exception("Not authenticated")
        
        result = await self.client(CreateChannelRequest(
            title=title,
            about=about,
            megagroup=False  # False = channel, True = supergroup
        ))
        
        channel = result.chats[0]
        return {
            "id": channel.id,
            "title": channel.title,
            "username": getattr(channel, 'username', None)
        }
    
    async def get_channel_photo(self, channel_id: int) -> Optional[bytes]:
        """Download channel profile photo."""
        if not await self.is_authenticated():
            raise Exception("Not authenticated")
            
        try:
            # Get the entity (channel/group)
            entity = await self.client.get_entity(channel_id)
            
            # Download profile photo into memory
            from io import BytesIO
            out = BytesIO()
            await self.client.download_profile_photo(entity, out, download_big=False)
            return out.getvalue()
        except Exception as e:
            logger.error(f"Error fetching photo for {channel_id}: {e}")
            return None

    async def get_channel_topics(self, channel_id: int) -> List[Dict[str, any]]:
        """List forum topics (subchats) inside a supergroup.

        Returns an empty list if the channel is not a forum supergroup.
        Telegram only exposes topics on supergroups with the forum flag
        enabled (admin must turn on Topics in group settings). The
        'General' topic is included with id=1.

        Resolution strategy:
          1. Try get_entity with the raw id (matches what get_channels
             returns to the frontend).
          2. If that fails, try the marked -100<id> form, which is what
             Telethon stores internally for channels.
          3. If both fail, refresh the dialog list and retry — handy
             after a fresh StringSession login when the entity cache is
             still cold.
        """
        if not await self.is_authenticated():
            raise Exception("Not authenticated")

        # GetForumTopicsRequest moved between Telethon namespaces across
        # versions. In the build currently deployed (1.43.2-style) it lives
        # under `telethon.tl.functions.messages`; older builds keep it under
        # `telethon.tl.functions.channels`. Try both, log clearly if the
        # symbol is missing entirely so we degrade to "no subchats" instead
        # of throwing 500.
        GetForumTopicsRequest = None
        try:
            from telethon.tl.functions.messages import (  # type: ignore
                GetForumTopicsRequest,
            )
        except ImportError:
            try:
                from telethon.tl.functions.channels import (  # type: ignore
                    GetForumTopicsRequest,
                )
            except ImportError:
                logger.error(
                    "GetForumTopicsRequest is not available in the installed "
                    "Telethon version under either telethon.tl.functions.messages "
                    "or telethon.tl.functions.channels. Forum-topic listing "
                    "disabled until Telethon is upgraded."
                )
                return []

        from telethon.tl.types import (
            Channel as TLChannel,
            ForumTopic,
            ForumTopicDeleted,
        )
        from telethon.errors import ChannelInvalidError, ChannelPrivateError

        # 1) Resolve the entity. Try both id forms, then fall back to a
        # full dialog refresh. Logged at info level so we can see exactly
        # which channels users hit topic-issues on.
        entity = None
        candidates = [channel_id]
        if isinstance(channel_id, int) and channel_id > 0:
            candidates.append(int(f"-100{channel_id}"))
        for candidate in candidates:
            try:
                entity = await self.client.get_entity(candidate)
                logger.info(
                    "get_channel_topics: resolved channel %s via candidate %s -> %s (megagroup=%s, forum=%s, broadcast=%s)",
                    channel_id, candidate, type(entity).__name__,
                    getattr(entity, "megagroup", None),
                    getattr(entity, "forum", None),
                    getattr(entity, "broadcast", None),
                )
                break
            except (ValueError, ChannelInvalidError, ChannelPrivateError) as e:
                logger.debug("Resolve attempt failed for %s: %s", candidate, e)
                continue
            except Exception as e:
                logger.warning("Unexpected resolve error for %s: %s", candidate, e)
                continue

        if entity is None:
            try:
                await self.client.get_dialogs(limit=None)
                entity = await self.client.get_entity(channel_id)
            except Exception as e:
                logger.warning(
                    "get_channel_topics: could not resolve channel %s after dialog refresh: %s",
                    channel_id, e,
                )
                return []

        # 2) Forum guard. Topics only exist on supergroup Channels with
        # the forum flag set. Bail cleanly otherwise.
        if not isinstance(entity, TLChannel):
            logger.info(
                "get_channel_topics: %s is %s, not a Channel; no topics.",
                channel_id, type(entity).__name__,
            )
            return []
        if not getattr(entity, "forum", False):
            logger.info(
                "get_channel_topics: channel %s is not a forum (forum flag is False). "
                "Admin must enable Topics in group settings.",
                channel_id,
            )
            return []

        # 3) Pull topics. Construct the request with whichever parameter
        # name this Telethon build uses. Older builds (channels namespace)
        # call it `channel: InputChannel`; the messages-namespace variant
        # uses `peer: InputPeer`. Probe with introspection so we work
        # across both without pinning a specific Telethon line.
        try:
            input_entity = await self.client.get_input_entity(entity)
            import inspect
            sig_params = set(inspect.signature(GetForumTopicsRequest.__init__).parameters)
            kwargs = {
                "offset_date": None,
                "offset_id": 0,
                "offset_topic": 0,
                "limit": 100,
            }
            if "peer" in sig_params:
                kwargs["peer"] = input_entity
            elif "channel" in sig_params:
                kwargs["channel"] = input_entity
            else:
                logger.error(
                    "GetForumTopicsRequest signature unrecognized: %s",
                    sig_params,
                )
                return []
            result = await self.client(GetForumTopicsRequest(**kwargs))
        except Exception as e:
            logger.warning(
                "GetForumTopicsRequest failed for channel %s: %s",
                channel_id, e,
            )
            return []

        topics: List[Dict[str, any]] = []
        for t in getattr(result, "topics", []):
            if isinstance(t, ForumTopicDeleted):
                continue
            if not isinstance(t, ForumTopic):
                continue
            topics.append({
                "id": t.id,
                "title": t.title,
                "icon_color": getattr(t, "icon_color", None),
                "icon_emoji_id": getattr(t, "icon_emoji_id", None),
                "closed": bool(getattr(t, "closed", False)),
                "hidden": bool(getattr(t, "hidden", False)),
                "pinned": bool(getattr(t, "pinned", False)),
            })
        logger.info(
            "get_channel_topics: returning %d topics for channel %s",
            len(topics), channel_id,
        )
        return topics

    async def get_dialog_filters(self) -> List[Dict[str, any]]:
        """Get list of dialog filters (folders)."""
        if not await self.is_authenticated():
            raise Exception("Not authenticated")
        
        from telethon.tl.functions.messages import GetDialogFiltersRequest
        from telethon.tl.types import DialogFilter, DialogFilterChatlist, DialogFilterDefault, PeerChannel, PeerChat, InputPeerChannel, InputPeerChat
        from telethon import utils
        
        result = await self.client(GetDialogFiltersRequest())
        
        # Handle different return types (Vector vs messages.DialogFilters)
        if hasattr(result, 'filters'):
            filters_list = result.filters
        else:
            filters_list = result
            
        filters = []
        for f in filters_list:
            # Skip default "All Chats" filter
            if isinstance(f, DialogFilterDefault):
                continue
                
            # Helper to get title string
            title = getattr(f, 'title', 'Unknown Folder')
            if hasattr(title, 'text'):
                title = title.text
                
            if isinstance(f, DialogFilter):
                included_peers = []
                for peer in f.include_peers:
                    peer_id = utils.get_peer_id(peer)
                    
                    # Normalize ID: remove -100 prefix for channels if present
                    # We need bare IDs to match get_channels output
                    
                    raw_id = peer_id
                    
                    # Handle InputPeer types which are common in DialogFilters
                    if isinstance(peer, (PeerChannel, InputPeerChannel)):
                         if hasattr(peer, 'channel_id'):
                             raw_id = peer.channel_id
                    elif isinstance(peer, (PeerChat, InputPeerChat)):
                         if hasattr(peer, 'chat_id'):
                             raw_id = peer.chat_id
                    
                    # Fallback: if utils.get_peer_id returned a marked ID (starts with -100), try to strip it
                    # This is a safety net if the above types didn't catch it
                    if isinstance(raw_id, int) and raw_id < 0:
                        # Convert -1001234567890 to 1234567890
                        s_id = str(raw_id)
                        if s_id.startswith("-100"):
                            try:
                                raw_id = int(s_id[4:])
                            except:
                                pass
                        elif s_id.startswith("-"):
                             try:
                                raw_id = int(s_id[1:])
                             except:
                                pass
                    
                    # Debug logging
                    logger.info(f"Folder {title} peer: {peer} -> ID: {peer_id} -> Raw: {raw_id}")
                    included_peers.append(raw_id)
                
                filters.append({
                    "id": f.id,
                    "title": title,
                    "included_peers": included_peers
                })
            elif isinstance(f, DialogFilterChatlist):
                 filters.append({
                    "id": f.id,
                    "title": title,
                    "type": "chatlist",
                    "included_peers": [utils.get_peer_id(p) for p in f.include_peers]
                 })
                 
        return filters
    
    async def log_out(self):
        """End this session on Telegram's side, so it disappears from the user's Devices."""
        await self.ensure_connected()
        await self.client.log_out()
        self._is_connected = False

    async def disconnect(self):
        """Disconnect the client."""
        if self.client and self.client.is_connected():
            await self.client.disconnect()
            self._is_connected = False


# Global registry of active clients
_active_clients: Dict[str, TelegramManager] = {}

def get_telegram_manager(user_id: str, session_string: str = None) -> TelegramManager:
    """Get or create a TelegramManager for a user.
    If a session_string is provided and differs from the cached one, replace the cached client.
    """
    if user_id in _active_clients:
        existing = _active_clients[user_id]
        # Replace if new session_string provided and differs from cached
        if session_string and session_string != existing.session_string:
            logger.info(f"Session string changed for {user_id}, replacing cached client")
            # Don't await disconnect here — caller handles async context
            _active_clients[user_id] = TelegramManager(user_id, session_string)
    else:
        _active_clients[user_id] = TelegramManager(user_id, session_string)
    return _active_clients[user_id]

async def cleanup_client(user_id: str):
    """Cleanup and remove a client from the registry."""
    if user_id in _active_clients:
        await _active_clients[user_id].disconnect()
        del _active_clients[user_id]

# Global bot client instance
_bot_client: Optional[TelegramClient] = None

async def get_bot_client() -> TelegramClient:
    """Get or create the Bot client."""
    global _bot_client
    if not _bot_client:
        if not config.TELEGRAM_BOT_TOKEN:
             raise Exception("TELEGRAM_BOT_TOKEN not set")
             
        _bot_client = TelegramClient(
            str(config.SESSION_DIR / "bot_session"),
            config.TELEGRAM_API_ID,
            config.TELEGRAM_API_HASH
        )
        await _bot_client.start(bot_token=config.TELEGRAM_BOT_TOKEN)
        
    if not _bot_client.is_connected():
        await _bot_client.connect()
        
    return _bot_client
