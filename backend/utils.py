import hashlib
import logging
import os

logger = logging.getLogger(__name__)

def hash_phone(phone: str) -> str:
    """
    Hashes a phone number using SHA-256 for privacy.
    Returns the hexadecimal digest.
    """
    if not phone:
        return ""
    return hashlib.sha256(phone.encode("utf-8")).hexdigest()


def encrypt_session(session_string: str) -> str:
    """Encrypt a Telegram session string for storage at rest.

    Uses Fernet (AES-128-CBC + HMAC-SHA256) via SESSION_ENCRYPTION_KEY env var.
    If no key is configured, returns the plaintext string (graceful degradation).
    """
    key = os.getenv("SESSION_ENCRYPTION_KEY")
    if not key:
        return session_string
    try:
        from cryptography.fernet import Fernet
        f = Fernet(key.encode() if isinstance(key, str) else key)
        return f.encrypt(session_string.encode("utf-8")).decode("utf-8")
    except Exception as e:
        logger.error(f"Failed to encrypt session string: {e}")
        return session_string


def decrypt_session(stored_value: str) -> str:
    """Decrypt a Telegram session string from storage.

    If SESSION_ENCRYPTION_KEY is not set or decryption fails (e.g. plaintext legacy data),
    returns the value as-is (graceful degradation for migration).
    """
    if not stored_value:
        return stored_value
    key = os.getenv("SESSION_ENCRYPTION_KEY")
    if not key:
        return stored_value
    try:
        from cryptography.fernet import Fernet
        f = Fernet(key.encode() if isinstance(key, str) else key)
        return f.decrypt(stored_value.encode("utf-8")).decode("utf-8")
    except Exception:
        # Not encrypted (legacy plaintext) or wrong key — return as-is
        return stored_value
