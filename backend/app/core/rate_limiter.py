"""Thread-safe sliding-window in-memory rate limiter for CampusFlow endpoints."""

from collections import defaultdict, deque
import threading
import time


class SlidingWindowRateLimiter:
    """Limits requests per key within a rolling time window."""

    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check_rate_limit(
        self,
        key: str,
        max_requests: int,
        window_seconds: int,
    ) -> int | None:
        """
        Check and record a request attempt for `key`.

        Returns:
            None if the request is permitted, otherwise the number of seconds
            until the oldest timestamp expires (for Retry-After).
        """
        if max_requests <= 0 or window_seconds <= 0:
            return None

        now = time.monotonic()
        cutoff = now - window_seconds

        with self._lock:
            bucket = self._buckets[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= max_requests:
                retry_after = max(1, int(bucket[0] + window_seconds - now) + 1)
                return retry_after

            bucket.append(now)
            return None

    def reset(self) -> None:
        """Clear all stored rate-limit buckets (useful in tests)."""
        with self._lock:
            self._buckets.clear()


chat_rate_limiter = SlidingWindowRateLimiter()
