"""Small HTTP helper with timeouts and a short retry on transient errors."""

from __future__ import annotations

import time
from typing import Any

import httpx

TRANSIENT = {408, 425, 429, 500, 502, 503, 504}


def request_json(
    method: str,
    url: str,
    *,
    headers: dict[str, str] | None = None,
    json: Any = None,
    timeout: float = 25.0,
    attempts: int = 3,
) -> httpx.Response:
    last: Exception | None = None
    for i in range(max(1, attempts)):
        try:
            with httpx.Client(timeout=timeout) as client:
                res = client.request(method, url, headers=headers, json=json)
            if res.status_code in TRANSIENT and i < attempts - 1:
                time.sleep(0.4 * (i + 1))
                continue
            return res
        except (httpx.TimeoutException, httpx.NetworkError) as exc:
            last = exc
            if i < attempts - 1:
                time.sleep(0.4 * (i + 1))
                continue
            raise
    if last:
        raise last
    raise RuntimeError("request failed without a response")
