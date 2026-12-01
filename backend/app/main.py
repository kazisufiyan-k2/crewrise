from __future__ import annotations

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import __version__
from app.agents import tools as _tools  # noqa: F401  (register tools)
from app.config import get_settings
from app.db.store import get_store
from app.routers import (
    agents_api,
    board,
    candidates,
    events,
    health,
    office,
    openings,
    pipeline as pipeline_router,
    portal,
    runs,
    student,
    work_test,
    workspace,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")

settings = get_settings()

app = FastAPI(
    title="RiseCrew API",
    description="Hire by proof, not by resume. FastAPI + LangGraph backend for the Homingo Hackathon Agents track.",
    version=__version__,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins + ["http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(runs.router)
app.include_router(openings.router)
app.include_router(workspace.router)
app.include_router(work_test.router)
app.include_router(board.router)
app.include_router(candidates.router)
app.include_router(office.router)
app.include_router(student.router)
app.include_router(agents_api.router)
app.include_router(events.router)
app.include_router(pipeline_router.router)
app.include_router(portal.router)

_HR = ("/board", "/workspace", "/hiring", "/candidates", "/openings", "/runs", "/work-test", "/office", "/agents", "/events", "/company")


@app.middleware("http")
async def role_wall(request, call_next):
    if request.method == "OPTIONS":
        return await call_next(request)
    header = request.headers.get("authorization")
    if header and header.lower().startswith("bearer ") and request.url.path.startswith(_HR):
        from app.student_portal import user_from_header

        user = user_from_header(header)
        if user and user.get("role") == "student":
            return JSONResponse({"detail": "Students cannot open hiring tools."}, status_code=403)
    return await call_next(request)


@app.on_event("startup")
def startup() -> None:
    get_store()
    from app.student_portal import seed_demo

    seed_demo()
    import os

    if os.environ.get("DISABLE_SCHEDULER") == "1":
        return
    import threading
    import time

    from app.pipeline import run_due_reminders

    def _loop() -> None:
        while True:
            try:
                run_due_reminders()
            except Exception:  # noqa: BLE001
                logging.getLogger("risecrew.pipeline").exception("reminder tick failed")
            time.sleep(60)

    threading.Thread(target=_loop, name="risecrew-reminders", daemon=True).start()


@app.get("/")
def root():
    return {
        "name": "RiseCrew API",
        "docs": "/docs",
        "health": "/health",
        "version": __version__,
    }
