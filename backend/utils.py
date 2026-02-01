import hashlib

def hash_phone(phone: str) -> str:
    """
    Hashes a phone number using SHA-256 for privacy.
    Returns the hexadecimal digest.
    """
    if not phone:
        return ""
    return hashlib.sha256(phone.encode("utf-8")).hexdigest()
