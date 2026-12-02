import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

# Telegram API Configuration
TELEGRAM_API_ID = int(os.getenv("TELEGRAM_API_ID", "0"))
TELEGRAM_API_HASH = os.getenv("TELEGRAM_API_HASH", "")

# Session Configuration
SESSION_DIR = Path(os.getenv("SESSION_DIR", "./sessions"))
SESSION_DIR.mkdir(exist_ok=True)

# Database Configuration (SQLite fallback path, not used when DATABASE_URL is set)
DB_PATH = os.getenv("DB_PATH", "data/telegram_feed.db")

# Server Configuration
HOST = os.getenv("HOST", "127.0.0.1")
PORT = int(os.getenv("PORT", "8000"))
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")

# Auto-detect local environment
INSTANCE_ID = os.getenv("INSTANCE_ID")
if not INSTANCE_ID:
    if "localhost" in FRONTEND_URL or "127.0.0.1" in FRONTEND_URL:
        INSTANCE_ID = "local"
    else:
        INSTANCE_ID = "default"

# Feed Configuration Storage
FEEDS_CONFIG_FILE = Path("./feeds_config.json")

# Payment Configuration
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")  # Your bot token from @BotFather
TELEGRAM_WEBHOOK_SECRET = os.getenv("TELEGRAM_WEBHOOK_SECRET", "")  # Random secret for webhook validation
PREMIUM_PRICE_STARS = int(os.getenv("PREMIUM_PRICE_STARS", "100"))  # Price in Telegram Stars

# Stripe Configuration
STRIPE_SECRET_KEY = os.getenv("STRIPE_SECRET_KEY", "")
STRIPE_PUBLISHABLE_KEY = os.getenv("STRIPE_PUBLISHABLE_KEY", "")
STRIPE_PRICE_ID = os.getenv("STRIPE_PRICE_ID", "")
STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET", "")

# T-Bank Configuration
TBANK_TERMINAL_KEY = os.getenv("TBANK_TERMINAL_KEY", "")
TBANK_PASSWORD = os.getenv("TBANK_PASSWORD", "")
TBANK_TEST_MODE = os.getenv("TBANK_TEST_MODE", "true").lower() == "true"

# Coinbase Configuration
COINBASE_API_KEY = os.getenv("COINBASE_API_KEY", "")
COINBASE_WEBHOOK_SECRET = os.getenv("COINBASE_WEBHOOK_SECRET", "")

# Admin Notification
# Legacy: raw admin phone (deprecated, use ADMIN_PHONE_HASH instead)
ADMIN_PHONE = os.getenv("ADMIN_PHONE")
if not ADMIN_PHONE and not os.getenv("ADMIN_PHONE_HASH"):
    print("WARNING: Neither ADMIN_PHONE nor ADMIN_PHONE_HASH set. Admin notifications will fail.")

# Session encryption key for encrypting Telegram session strings at rest
# Generate with: python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
SESSION_ENCRYPTION_KEY = os.getenv("SESSION_ENCRYPTION_KEY")

# Admin phone hash (SHA-256) — store hash in env instead of raw phone for privacy
# Generate with: python -c "from utils import hash_phone; print(hash_phone('+1234567890'))"
ADMIN_PHONE_HASH = os.getenv("ADMIN_PHONE_HASH")

# Admin Telegram DM notifications (new: direct chat_id, does not require the
# admin to be a registered user). Get your chat_id by messaging @userinfobot
# on Telegram, or by starting a chat with the bot and inspecting
# https://api.telegram.org/bot<TOKEN>/getUpdates.
ADMIN_CHAT_ID = os.getenv("ADMIN_CHAT_ID", "")
ADMIN_NOTIFICATIONS_ENABLED = os.getenv("ADMIN_NOTIFICATIONS_ENABLED", "false").lower() == "true"
# Bot messages to users (e.g. "your feeds are paused"). Off until explicitly enabled.
USER_NOTICES_ENABLED = os.getenv("USER_NOTICES_ENABLED", "false").lower() == "true"
