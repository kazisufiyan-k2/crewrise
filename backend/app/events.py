from __future__ import annotations

import asyncio
import json
import logging
from typing import Any, AsyncIterator
from uuid import uuid4

from app.db.store import get_store
from app.schemas import ActivityItem
from app.timeutil import clock

log = logging.getLogger("risecrew.events")


class EventBus:
    """In-process pub/sub used by the SSE endpoint and the hiring graph."""

    def __init__(self) -> None:
        self._subs: list[asyncio.Queue[dict[str, Any]]] = []
        self._lock = asyncio.Lock()

    async def subscribe(self) -> asyncio.Queue[dict[str, Any]]:
        q: asyncio.Queue[dict[str, Any]] = asyncio.Queue(maxsize=200)
        async with self._lock:
            self._subs.append(q)
        return q

    async def unsubscribe(self, q: asyncio.Queue[dict[str, Any]]) -> None:
        async with self._lock:
            if q in self._subs:
                self._subs.remove(q)

    def publish_nowait(self, event: dict[str, Any]) -> None:
        stale: list[asyncio.Queue[dict[str, Any]]] = []
        for q in list(self._subs):
            try:
                q.put_nowait(event)
            except asyncio.QueueFull:
                stale.append(q)
        for q in stale:
            if q in self._subs:
                self._subs.remove(q)

    def emit(
        self,
        *,
        agent: str,
        text: str,
        tool: str | None = None,
        job_id: str | None = None,
        source: str | None = None,
        kind: str = "activity",
        extra: dict[str, Any] | None = None,
    ) -> ActivityItem:
        item = ActivityItem(
            id=uuid4().hex[:12],
            agent=agent,  # type: ignore[arg-type]
            text=text,
            time=clock(),
            tool=tool,
            job_id=job_id,
            source=source,  # type: ignore[arg-type]
        )
        try:
            get_store().insert_event(item)
        except Exception:  # noqa: BLE001
            log.exception("failed to persist event")
        payload = item.model_dump(by_alias=True)
        if extra:
            payload.update(extra)
        self.publish_nowait({"event": kind, "data": payload})
        return item


BUS = EventBus()


async def sse_stream(job_id: str | None = None) -> AsyncIterator[str]:
    q = await BUS.subscribe()
    try:
        # Hello event so the client knows the stream is live
        hello = json.dumps({"ok": True, "jobId": job_id})
        yield f"event: hello\ndata: {hello}\n\n"
        while True:
            try:
                msg = await asyncio.wait_for(q.get(), timeout=25)
            except TimeoutError:
                yield ": keepalive\n\n"
                continue
            data = msg.get("data") or {}
            if job_id and data.get("jobId") not in {job_id, None} and data.get("job_id") not in {job_id, None}:
                continue
            ev = msg.get("event") or "activity"
            yield f"event: {ev}\ndata: {json.dumps(data)}\n\n"
    finally:
        await BUS.unsubscribe(q)
