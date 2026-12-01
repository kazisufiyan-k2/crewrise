from __future__ import annotations

import logging
import re
from typing import Any
from uuid import uuid4

from langgraph.types import Command

from app.agents.graph import get_graph
from app.agents.registry import get_agent
from app.agents.tools import call_tool
from app.db.store import get_store
from app.events import BUS
from app.llm import client as llm
from app.schemas import AgentRunResponse, Opening
from app.timeutil import iso

log = logging.getLogger("risecrew.runner")


def _slug(title: str, location: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", f"{title}-{location}".lower()).strip("-")
    token = uuid4().hex[:6]
    return (base[:40] + "-" + token) if base else f"job-{token}"


def _config(thread_id: str) -> dict[str, Any]:
    return {"configurable": {"thread_id": thread_id}}


def _interrupt_payload(result: Any) -> dict[str, Any] | None:
    if not isinstance(result, dict):
        return None
    interrupts = result.get("__interrupt__") or []
    if not interrupts:
        return None
    first = interrupts[0]
    value = getattr(first, "value", first)
    return value if isinstance(value, dict) else {"message": str(value)}


def start_hiring_run(prompt: str) -> str:
    """Create a job, run the graph until the first approval interrupt, return run id."""
    store = get_store()
    # Cheap title guess so the job has a readable id even before Captain finishes
    draft, draft_source = llm.plan_hire(prompt)
    run_id = _slug(draft.get("title") or "hire", draft.get("location") or "")
    store.upsert_job(
        {
            "id": run_id,
            "title": draft.get("title") or "New hire",
            "location": draft.get("location") or "",
            "type": draft.get("type") or "Full time · On site",
            "salary": draft.get("salary") or "Not set",
            "status": "active",
            "tone": "captain",
            "skills": draft.get("must_have") or [],
            "candidates_count": 0,
            "verified_count": 0,
            "request_text": prompt,
            "workspace": {"openingId": run_id, "request": prompt, "chat": [], "skills": [], "candidates": [], "questions": [], "activity": []},
            "graph_status": "planning",
            "pending_approval": None,
            "created_at": iso(),
        }
    )
    BUS.emit(agent="owner", text=f"Created the request for {draft.get('title') or 'a new hire'}", job_id=run_id)
    graph = get_graph()
    state = {
        "prompt": prompt,
        # Captain reuses this plan instead of calling the LLM a second time (saves free-tier quota)
        "draft_plan": draft,
        "draft_source": draft_source,
        "run_id": run_id,
        "opening_id": run_id,
        "chat": [],
        "sources": {},
        "graph_status": "planning",
    }
    result = graph.invoke(state, config=_config(run_id))
    pending = _interrupt_payload(result)
    if pending:
        store.update_job(run_id, {"graph_status": "needs_approval", "pending_approval": pending, "status": "active"})
    return run_id


def resume_hiring_run(run_id: str, decision: str, note: str | None = None) -> dict[str, Any]:
    graph = get_graph()
    payload = {"decision": decision, "note": note}
    result = graph.invoke(Command(resume=payload), config=_config(run_id))
    pending = _interrupt_payload(result)
    store = get_store()
    if pending:
        store.update_job(run_id, {"graph_status": "needs_approval", "pending_approval": pending})
    else:
        status = "done"
        if isinstance(result, dict) and result.get("graph_status") == "rejected":
            status = "rejected"
        store.update_job(run_id, {"graph_status": status, "pending_approval": None})
    return {"ok": True, "pending": pending, "status": get_store().get_job(run_id)}


def run_agent(name: str, payload: dict[str, Any], job_id: str | None = None) -> AgentRunResponse:
    """Generic entry point so agents can later do non-hiring work too."""
    agent = get_agent(name)
    text = (
        payload.get("prompt")
        or payload.get("task")
        or payload.get("input")
        or payload.get("text")
        or ""
    )
    if not isinstance(text, str):
        text = str(text)
    BUS.emit(agent=name, text=f"{agent.role} started a run", job_id=job_id, tool="LangGraph")

    if name == "captain":
        plan, source = llm.plan_hire(text or "Need a team member")
        result = {"plan": plan}
    elif name == "scout":
        title = payload.get("title") or ""
        location = payload.get("location") or ""
        query = text or f"{title} {location}".strip() or title or "software engineer India"
        people = call_tool(
            "crustdata.search_people",
            query=query,
            title=title or query,
            location=location,
            job_id=job_id or "search",
            limit=int(payload.get("limit") or 6),
        )
        result, source = people, people.get("source") or "demo"
    elif name == "proof":
        query = text or payload.get("claim") or payload.get("url") or ""
        if payload.get("url"):
            raw = call_tool("olostep.scrape_url", url=payload["url"])
        else:
            raw = call_tool("olostep.search_web", query=str(query), limit=5, scrape=True)
        result, source = raw, raw.get("source") or "demo"
    elif name == "rise":
        from app.student import match_resume

        resume = payload.get("resume_text") or payload.get("resume") or ""
        job = payload.get("job_text") or payload.get("job") or text
        matched = match_resume(str(resume), str(job))
        result, source = matched, matched.get("source") or "demo"
    else:
        result, source = {"echo": payload, "agent": name}, "demo"

    BUS.emit(agent=name, text=f"{agent.role} finished a run", job_id=job_id, source=source)
    return AgentRunResponse(agent=name, result=result if isinstance(result, dict) else {"value": result}, source=source)  # type: ignore[arg-type]
