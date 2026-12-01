from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse

from app.db.store import get_store
from app.events import sse_stream
from app.schemas import ActivityItem

router = APIRouter()


@router.get("/events", response_model=list[ActivityItem])
def list_events(job_id: str | None = None, limit: int = 80):
    return get_store().list_events(job_id, limit=limit)


@router.get("/events/stream")
async def stream(request: Request, job_id: str | None = None, runId: str | None = None):
    target = job_id or runId

    async def gen():
        async for chunk in sse_stream(target):
            if await request.is_disconnected():
                break
            yield chunk

    return StreamingResponse(
        gen(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
