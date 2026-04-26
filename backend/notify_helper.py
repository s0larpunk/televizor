"""Postgres LISTEN/NOTIFY for instant feed-config sync.

Background:
    The feed worker reconciles its in-memory handlers against the DB on a
    loop. Without LISTEN/NOTIFY this means a periodic poll (every N seconds),
    which adds lag between a user changing a feed and the worker honoring it.

This module:
    - notify_change(): fire a NOTIFY on every mutation (feed CRUD, tier
      change, session change). Fire-and-forget; swallows all errors so a
      broken NOTIFY never breaks the user-facing write path.
    - listen_for_changes(): runs as a background task in the worker. Sets an
      asyncio.Event each time it receives a NOTIFY. The worker waits on this
      event with a timeout so it still resyncs periodically as a safety net
      in case a NOTIFY was missed during a reconnect window.

Degradation:
    - SQLite (no LISTEN/NOTIFY support): notify_change is a no-op,
      listen_for_changes returns immediately. Worker falls back to polling.
    - asyncpg missing: same fallback.
    - Connection drops: listener reconnects with exponential backoff.
"""

import asyncio
import logging
import os
from typing import Optional

logger = logging.getLogger(__name__)

# Channel name. Postgres identifiers are case-folded unless quoted; keep
# lowercase here to avoid surprises on the LISTEN side.
CHANNEL = "feed_changes"

# Cap NOTIFY payload to keep within Postgres's ~8000-byte limit comfortably.
_MAX_PAYLOAD_LEN = 200


def is_postgres() -> bool:
    url = os.getenv("DATABASE_URL", "")
    return url.startswith("postgres://") or url.startswith("postgresql://")


def _normalize_url(url: str) -> str:
    """asyncpg accepts postgresql:// but not postgres://."""
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql://", 1)
    return url


def notify_change(payload: str = "") -> None:
    """Fire a Postgres NOTIFY. No-op on SQLite. Swallows all errors.

    Safe to call from any sync code path. Uses the existing SQLAlchemy
    engine to keep connection management consistent with the rest of the
    backend (no separate pool).
    """
    if not is_postgres():
        return
    try:
        from database import engine
        from sqlalchemy import text

        # NOTIFY does not accept bind parameters in the payload literal,
        # so escape single quotes manually and cap the length.
        safe = payload.replace("'", "''")[:_MAX_PAYLOAD_LEN]
        with engine.connect() as conn:
            conn.execute(text(f"NOTIFY {CHANNEL}, '{safe}'"))
            conn.commit()
    except Exception as exc:  # noqa: BLE001
        logger.warning("NOTIFY failed (non-fatal): %s", exc)


async def listen_for_changes(event: asyncio.Event) -> None:
    """LISTEN on CHANNEL; set the event whenever a NOTIFY arrives.

    Reconnects forever with exponential backoff. Designed to be launched as
    a background task (asyncio.create_task) and cancelled on shutdown.
    """
    if not is_postgres():
        logger.info("LISTEN/NOTIFY disabled (not PostgreSQL); polling only.")
        return

    try:
        import asyncpg  # type: ignore
    except ImportError:
        logger.warning("asyncpg not installed; polling only.")
        return

    url = _normalize_url(os.getenv("DATABASE_URL", ""))
    if not url:
        return

    backoff = 1
    while True:
        conn: Optional["asyncpg.Connection"] = None
        try:
            # Railway and most managed Postgres providers accept the DSN as-is.
            # asyncpg negotiates SSL automatically when sslmode=require is in
            # the URL or when the server requires it.
            conn = await asyncpg.connect(url)

            def _on_notify(connection, pid, channel, payload):  # noqa: ARG001
                logger.debug("NOTIFY received on %s: %r", channel, payload)
                event.set()

            await conn.add_listener(CHANNEL, _on_notify)
            logger.info("LISTEN/NOTIFY: subscribed to '%s'", CHANNEL)
            backoff = 1  # reset after successful connect

            # Hold the connection open. asyncpg dispatches notifications via
            # the registered callback; we just need to keep the loop alive.
            while not conn.is_closed():
                await asyncio.sleep(60)

            raise ConnectionError("listener connection closed by server")
        except asyncio.CancelledError:
            logger.info("LISTEN/NOTIFY listener cancelled.")
            if conn is not None:
                try:
                    await conn.close()
                except Exception:  # noqa: BLE001
                    pass
            raise
        except Exception as exc:  # noqa: BLE001
            logger.warning("LISTEN error: %s. Reconnecting in %ss.", exc, backoff)
            if conn is not None:
                try:
                    await conn.close()
                except Exception:  # noqa: BLE001
                    pass
            await asyncio.sleep(backoff)
            backoff = min(backoff * 2, 60)
