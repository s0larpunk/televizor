import redis
import os
import time
import logging
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

# Create Redis client
redis_client = redis.from_url(REDIS_URL, decode_responses=True)

# Throttle repeated "Redis unreachable" log spam — one warning per interval.
_LAST_REDIS_WARNING_TS = 0.0
_REDIS_WARNING_INTERVAL_SEC = 300


def _warn_redis_unavailable(exc: Exception) -> None:
    global _LAST_REDIS_WARNING_TS
    now = time.time()
    if now - _LAST_REDIS_WARNING_TS >= _REDIS_WARNING_INTERVAL_SEC:
        logger.warning(
            f"Redis unavailable ({exc.__class__.__name__}: {exc}). "
            f"Rate limiting is degraded (fail-open); actions will be allowed. "
            f"Set REDIS_URL or provision a Redis service to restore enforcement."
        )
        _LAST_REDIS_WARNING_TS = now


class RateLimiter:
    """Distributed rate limiter using Redis."""

    @staticmethod
    def check_rate_limit(user_id: str, key: str, max_hourly: int = None, max_daily: int = None) -> bool:
        """
        Check if action is allowed under rate limits.
        Returns True if allowed, False if limit exceeded.

        Fails open: if Redis is unreachable, returns True and logs a throttled
        warning. Rate limiting is a "nice to have" cap; a dead Redis must not
        turn into a total denial of service across the message pipeline.
        """
        if not max_hourly and not max_daily:
            return True

        try:
            now = int(time.time())
            pipe = redis_client.pipeline()

            # Keys for sliding windows (or simple buckets for efficiency)
            # Using simple hourly/daily buckets for simplicity and performance
            hour_key = f"rate:{user_id}:{key}:hour:{now // 3600}"
            day_key = f"rate:{user_id}:{key}:day:{now // 86400}"

            # Increment counters
            if max_hourly:
                pipe.incr(hour_key)
                pipe.expire(hour_key, 3600 * 2)  # Expire after 2 hours

            if max_daily:
                pipe.incr(day_key)
                pipe.expire(day_key, 86400 * 2)  # Expire after 2 days

            results = pipe.execute()

            # Check results
            idx = 0
            if max_hourly:
                current_hour_count = results[idx]
                if current_hour_count > max_hourly:
                    return False
                idx += 2  # incr + expire

            if max_daily:
                current_day_count = results[idx]
                if current_day_count > max_daily:
                    return False

            # Note: counters are incremented before the check (increment-then-check).
            # This means denied requests still inflate the counter. This is intentional:
            # over-counting errs on the side of rate limiting, which is the safer default.
            return True

        except (redis.ConnectionError, redis.TimeoutError, ConnectionRefusedError, OSError) as e:
            _warn_redis_unavailable(e)
            return True
