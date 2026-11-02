"""
DiscoveryOS Network & Resilience Utilities

Provides robust retry-with-backoff, jitter, timeout controls, and graceful fallbacks
for all external literature, patent, and LLM API requests.
"""

import time
import random
import logging
import functools
import urllib.request
import urllib.error
import json
from typing import Callable, Any, TypeVar

logger = logging.getLogger('discoveryos.resilience')

T = TypeVar('T')


def retry_with_backoff(
    max_retries: int = 3,
    initial_delay: float = 1.0,
    backoff_factor: float = 2.0,
    jitter: bool = True,
    retry_exceptions: tuple = (
        urllib.error.URLError,
        urllib.error.HTTPError,
        TimeoutError,
        ConnectionError,
        Exception,
    ),
    fallback_factory: Callable[..., Any] | None = None,
):
    """
    Decorator for retrying unstable external network / LLM calls with exponential backoff and jitter.

    - Handles HTTP 429 (Too Many Requests), 500, 502, 503, 504 and socket timeouts.
    - If all retries are exhausted and a fallback_factory is provided, calls fallback_factory(*args, **kwargs).
    - Otherwise re-raises or returns a safe empty default.
    """
    def decorator(func: Callable[..., T]) -> Callable[..., T]:
        @functools.wraps(func)
        def wrapper(*args, **kwargs) -> T:
            delay = initial_delay
            last_exception = None

            for attempt in range(1, max_retries + 1):
                try:
                    return func(*args, **kwargs)
                except retry_exceptions as exc:
                    last_exception = exc
                    
                    # Inspect HTTP status code if HTTPError
                    status_code = getattr(exc, 'code', None)
                    is_rate_limited = status_code == 429
                    
                    # If client 400 or 404 (non-recoverable), do not retry unless it's a transient 429
                    if status_code and status_code in (400, 401, 403, 404) and not is_rate_limited:
                        logger.warning(f"[{func.__name__}] Non-retryable HTTP {status_code}: {exc}. Aborting retry loop.")
                        break

                    # Compute backoff with jitter
                    current_delay = delay
                    if jitter:
                        current_delay += random.uniform(0, 0.5 * delay)

                    # If rate limited with Retry-After header, respect it
                    if hasattr(exc, 'headers') and exc.headers and 'Retry-After' in exc.headers:
                        try:
                            retry_after = float(exc.headers['Retry-After'])
                            current_delay = max(current_delay, retry_after)
                        except (ValueError, TypeError):
                            pass

                    logger.warning(
                        f"[{func.__name__}] Attempt {attempt}/{max_retries} failed ({exc}). Retrying in {current_delay:.2f}s..."
                    )

                    if attempt < max_retries:
                        time.sleep(current_delay)
                        delay *= backoff_factor

            logger.error(
                f"[{func.__name__}] All {max_retries} retry attempts exhausted. Final exception: {last_exception}"
            )

            if fallback_factory is not None:
                logger.info(f"[{func.__name__}] Invoking resilience fallback handler.")
                return fallback_factory(*args, **kwargs)

            # Re-raise or return None depending on call signature expectation
            raise last_exception or RuntimeError(f"Failed to execute {func.__name__} after retries")

        return wrapper
    return decorator


def safe_http_get_json(
    url: str,
    headers: dict | None = None,
    timeout: int = 15,
    max_retries: int = 3
) -> dict | list | None:
    """
    Executes a resilient GET request returning parsed JSON, with automatic retry and timeout guardrails.
    """
    req_headers = {
        'User-Agent': 'DiscoveryOS/1.0 (Autonomous AI Research; mailto:contact@discoveryos.ai)',
        'Accept': 'application/json',
    }
    if headers:
        req_headers.update(headers)

    req = urllib.request.Request(url, headers=req_headers)

    @retry_with_backoff(max_retries=max_retries, initial_delay=1.0, fallback_factory=lambda *a, **k: None)
    def _execute():
        with urllib.request.urlopen(req, timeout=timeout) as response:
            if response.status == 200:
                raw = response.read().decode('utf-8', errors='ignore')
                return json.loads(raw)
            return None

    return _execute()
