"""Helpers that assemble frontend-shaped payloads from the store."""

from __future__ import annotations

from typing import Any

from app.db.store import _load, get_store, opening_from_row
from app.fixtures.demo import DEMO_EVAL
from app.schemas import ActivityItem, EvalSampleRow, OfficeAction, OfficeDesk, Opening, RecentRun, WorkspaceData
from app.timeutil import relative

STATUS_MAP = {
    "needs_approval": "Needs approval",
    "planning": "Running",
    "running": "Running",
    "idle": "Done",
    "done": "Done",
    "rejected": "Done",
}


def recent_runs() -> list[RecentRun]:
    store = get_store()
    jobs = store.list_jobs()
    runs: list[RecentRun] = []
    for job in jobs:
        status = STATUS_MAP.get(job.get("graph_status") or "", "Done")
        if job.get("pending_approval"):
            status = "Needs approval"
        title = job.get("title") or "Hire"
        loc = (job.get("location") or "").split(",")[0]
        if loc:
            title = f"{title}, {loc}"
        agent = "captain"
        if status == "Running":
            agent = "scout"
        elif job.get("graph_status") == "done":
            agent = "proof"
        runs.append(
            RecentRun(
                id=job["id"],
                title=title,
                status=status,  # type: ignore[arg-type]
                agent=agent,  # type: ignore[arg-type]
                time=relative(job.get("updated_at")),
            )
        )
        if len(runs) >= 8:
            break
    return runs


def get_workspace(opening_id: str) -> WorkspaceData | None:
    store = get_store()
    job = store.get_job(opening_id)
    if not job:
        return None
    ws = _load(job.get("workspace"), {}) or {}
    candidates = store.list_candidates(opening_id)
    activity = store.list_events(opening_id, limit=40)
    skills = ws.get("skills") or _load(job.get("skills"), [])
    # skills may be a list of strings on the job row
    if skills and isinstance(skills[0], str):
        skills = [{"skill": s, "level": "Must have", "why": ""} for s in skills]
    return WorkspaceData(
        opening_id=opening_id,
        request=job.get("request_text") or ws.get("request") or "",
        chat=ws.get("chat") or [],
        skills=skills,
        candidates=candidates,
        questions=ws.get("questions") or [],
        activity=list(reversed(activity)) if activity else [],
        pending_approval=_load(job.get("pending_approval"), None),
        graph_status=job.get("graph_status") or "idle",
        sources=ws.get("sources") or {},
        title=job.get("title") or None,
        location=job.get("location") or None,
        salary=job.get("salary") or None,
    )


def office_desks() -> list[OfficeDesk]:
    store = get_store()
    jobs = store.list_jobs()
    pending = next((j for j in jobs if j.get("graph_status") == "needs_approval" or j.get("pending_approval")), None)
    running = next((j for j in jobs if (j.get("graph_status") or "") in {"running", "planning"}), None)
    latest = jobs[0] if jobs else None

    def href_for(job: dict[str, Any] | None, fallback: str) -> str:
        return f"/app/workspace/{job['id']}" if job else fallback

    captain_task = "Ready for your next hire. Describe a role on Home to start a run."
    captain_mood = "idle"
    captain_progress = 0
    captain_step = 0
    captain_label = "Idle"
    captain_result = "No active plan."
    captain_action = OfficeAction(label="Start a hire", href="/app")
    if pending:
        pa = pending.get("pending_approval")
        if isinstance(pa, str):
            import json

            try:
                pa = json.loads(pa)
            except Exception:  # noqa: BLE001
                pa = {"message": pa}
        message = (pa or {}).get("message") if isinstance(pa, dict) else "Waiting for your approval."
        captain_task = message or "Waiting for your approval."
        captain_mood = "idle"
        captain_progress = 80
        captain_step = 4
        captain_label = "Owner approval"
        captain_result = f"The plan for {pending.get('title')} is ready."
        captain_action = OfficeAction(label="Review and approve", href=href_for(pending, "/app"))
    elif running:
        captain_task = f"Running the hire for {running.get('title')}."
        captain_mood = "working"
        captain_progress = 40
        captain_step = 2
        captain_label = "Crew at work"
        captain_result = "Scout and Proof are working through the plan."
        captain_action = OfficeAction(label="Open workspace", href=href_for(running, "/app"))

    events = store.list_events(limit=20)
    scout_ev = next((e for e in events if e.agent == "scout"), None)
    proof_ev = next((e for e in events if e.agent == "proof"), None)
    rise_ev = next((e for e in events if e.agent == "rise"), None)

    return [
        OfficeDesk(
            agent="captain",
            task=captain_task,
            progress=captain_progress,
            mood=captain_mood,  # type: ignore[arg-type]
            tool="LangGraph",
            step=captain_step or 1,
            steps=5,
            step_label=captain_label,
            last_result=captain_result,
            action=captain_action,
        ),
        OfficeDesk(
            agent="scout",
            task=scout_ev.text if scout_ev else "Ready to build a checklist and search for people.",
            progress=50 if running else 0,
            mood="working" if running else "idle",
            tool="Crustdata",
            step=2 if running else 0 or 1,
            steps=4,
            step_label="Sourcing" if running else "Idle",
            last_result=scout_ev.text if scout_ev else "No recent search.",
            action=OfficeAction(label="Open workspace", href=href_for(running or pending or latest, "/app/openings")),
        ),
        OfficeDesk(
            agent="proof",
            task=proof_ev.text if proof_ev else "Ready to check claims against public evidence.",
            progress=33 if proof_ev else 0,
            mood="thinking" if proof_ev and (running or pending) else "idle",
            tool="Olostep",
            step=1,
            steps=3,
            step_label="Checking claims" if proof_ev else "Idle",
            last_result=proof_ev.text if proof_ev else "No recent check.",
            action=OfficeAction(label="Open board", href="/app/board"),
        ),
        OfficeDesk(
            agent="rise",
            task=rise_ev.text if rise_ev else "Ready to match a student resume with a job post.",
            progress=100 if rise_ev else 0,
            mood="happy" if rise_ev else "idle",
            tool="Gemini",
            step=4 if rise_ev else 1,
            steps=4,
            step_label="Learning plan ready" if rise_ev else "Idle",
            last_result=rise_ev.text if rise_ev else "Open the Student flow to start.",
            action=OfficeAction(label="Open student flow", href="/app/student"),
        ),
    ]


def eval_sample() -> list[EvalSampleRow]:
    return [EvalSampleRow.model_validate(r) for r in DEMO_EVAL]
