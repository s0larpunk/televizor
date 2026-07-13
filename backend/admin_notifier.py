"""Admin notification module.

Fire-and-forget notifications to an admin Telegram chat via the existing bot
(TELEGRAM_BOT_TOKEN). Events: new signup, trial start, upgrade, downgrade,
referral bonus, payment received.

Notifications are gated by ADMIN_NOTIFICATIONS_ENABLED so local/staging
environments do not spam production chat. Failures are logged and never raised
— notifications must never block or break a user-facing flow.
"""

import asyncio
import hashlib
import logging
from datetime import datetime
from typing import Optional

import httpx

import config

logger = logging.getLogger(__name__)

_TELEGRAM_API_TIMEOUT = 5.0  # seconds


def uid_from_phone(phone: Optional[str]) -> str:
    """Stable anonymous identifier derived from phone. First 8 hex chars of SHA-256."""
    if not phone:
        return "unknown"
    return hashlib.sha256(phone.encode("utf-8")).hexdigest()[:8]


def _timestamp() -> str:
    return datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC")


def _enabled() -> bool:
    if not config.ADMIN_NOTIFICATIONS_ENABLED:
        return False
    if not config.TELEGRAM_BOT_TOKEN:
        logger.debug("Admin notifications enabled but TELEGRAM_BOT_TOKEN missing; skipping.")
        return False
    if not config.ADMIN_CHAT_ID:
        logger.debug("Admin notifications enabled but ADMIN_CHAT_ID missing; skipping.")
        return False
    return True


async def _send(text: str) -> None:
    """Actually hit the Telegram Bot API. Swallows all errors."""
    url = f"https://api.telegram.org/bot{config.TELEGRAM_BOT_TOKEN}/sendMessage"
    payload = {
        "chat_id": config.ADMIN_CHAT_ID,
        "text": text,
        "disable_web_page_preview": True,
    }
    try:
        async with httpx.AsyncClient(timeout=_TELEGRAM_API_TIMEOUT) as client:
            response = await client.post(url, json=payload)
            if response.status_code != 200:
                logger.warning(
                    "Admin notification failed: status=%s body=%s",
                    response.status_code,
                    response.text[:200],
                )
    except Exception as exc:  # noqa: BLE001
        logger.warning("Admin notification error: %s", exc)


def send_admin_notification(text: str) -> None:
    """Fire-and-forget: schedules the send on the running event loop.

    Safe to call from any async context. If no event loop is running (sync
    script, test harness), the notification is dropped with a debug log.
    """
    if not _enabled():
        return
    try:
        loop = asyncio.get_running_loop()
        loop.create_task(_send(text))
    except RuntimeError:
        logger.debug("No running event loop; admin notification skipped.")


# ---------------------------------------------------------------------------
# Event helpers — one per event type. Keeps formatting consistent across callers.
# ---------------------------------------------------------------------------

def notify_signup(phone: str) -> None:
    send_admin_notification(
        f"New signup\n"
        f"uid: {uid_from_phone(phone)}\n"
        f"t: {_timestamp()}"
    )


def notify_trial_started(phone: str, expires: datetime) -> None:
    send_admin_notification(
        f"Trial started\n"
        f"uid: {uid_from_phone(phone)}\n"
        f"tier: trial\n"
        f"expires: {expires.strftime('%Y-%m-%d')}"
    )


def notify_upgrade(
    phone: str,
    tier: str,
    duration_days: int,
    method: Optional[str],
    telegram_id: Optional[int] = None,
) -> None:
    lines = [
        "Upgrade",
        f"uid: {uid_from_phone(phone)}",
    ]
    if telegram_id:
        lines.append(f"tg: {telegram_id}")
    lines.append(f"tier: {tier}")
    lines.append(f"duration: {duration_days}d")
    if method:
        lines.append(f"method: {method}")
    send_admin_notification("\n".join(lines))


def notify_downgrade(phone: str, to_tier: str = "free") -> None:
    send_admin_notification(
        f"Downgrade\n"
        f"uid: {uid_from_phone(phone)}\n"
        f"to: {to_tier}"
    )


def notify_referral_applied(
    referred_phone: str,
    referrer_phone: str,
    bonus_days: int,
) -> None:
    send_admin_notification(
        f"Referral applied\n"
        f"referred uid: {uid_from_phone(referred_phone)}\n"
        f"referrer uid: {uid_from_phone(referrer_phone)}\n"
        f"bonus: {bonus_days}d both"
    )


def notify_payment(
    phone: str,
    amount,
    currency: str,
    provider: str,
) -> None:
    send_admin_notification(
        f"Payment received\n"
        f"uid: {uid_from_phone(phone)}\n"
        f"amount: {amount} {currency}\n"
        f"provider: {provider}"
    )


# ---------------------------------------------------------------------------
# Error reporting — surface production errors to the admin chat.
#
# Two design constraints:
#   1. Must never spam. A single failing dependency (e.g. Coinbase 503) can
#      fire dozens of identical errors per minute. We dedup by category +
#      summary key with a sliding cooldown window.
#   2. Must never raise. If the alert itself blows up, swallow it — we are
#      already in someone's exception handler.
# ---------------------------------------------------------------------------

# Per-key cooldown in seconds. Tuned so transient blips dedupe but a
# slow-burn outage still pings every few minutes.
_ERROR_COOLDOWN_SECONDS = 300

# In-memory map of error_key -> last-sent unix timestamp. Survives only
# the process lifetime, which is fine — process restart counts as a new
# blast radius worth notifying about.
_recent_error_sends: dict[str, float] = {}

# Hard cap on the detail string we forward. Telegram messages are limited
# to ~4096 chars; we leave headroom for headers and code formatting.
_MAX_DETAIL_LEN = 1500


def notify_error(
    category: str,
    summary: str,
    detail: Optional[str] = None,
    user_phone: Optional[str] = None,
) -> None:
    """Fire-and-forget error alert to the admin chat.

    Args:
        category: short bucket name, used for dedup. Examples: "coinbase",
            "stripe", "tbank", "telethon-session", "worker-crash".
        summary: one-line description. Used as part of the dedup key, so
            keep it stable across identical errors (e.g. "503 from
            commerce.coinbase.com" — not "503 at 12:34:56").
        detail: optional verbose context (stack trace, response body).
            Truncated to _MAX_DETAIL_LEN.
        user_phone: optional, included as anonymized uid if present.
    """
    if not _enabled():
        return

    import time

    key = f"{category}::{summary}"[:200]
    now = time.time()
    last = _recent_error_sends.get(key, 0.0)
    if now - last < _ERROR_COOLDOWN_SECONDS:
        # Same error fired recently — suppress to avoid blast.
        logger.debug("notify_error suppressed (cooldown): %s", key)
        return
    _recent_error_sends[key] = now

    lines = [
        "⚠️ Error",
        f"category: {category}",
        f"summary: {summary}",
        f"t: {_timestamp()}",
    ]
    if user_phone:
        lines.append(f"uid: {uid_from_phone(user_phone)}")
    if detail:
        truncated = detail[:_MAX_DETAIL_LEN]
        if len(detail) > _MAX_DETAIL_LEN:
            truncated += f"\n…[truncated {len(detail) - _MAX_DETAIL_LEN} chars]"
        lines.append("detail:")
        lines.append(truncated)

    text = "\n".join(lines)
    try:
        send_admin_notification(text)
    except Exception as exc:  # noqa: BLE001
        # Already in someone's except — never raise from a notifier.
        logger.warning("notify_error itself failed: %s", exc)
