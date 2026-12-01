from __future__ import annotations

import logging
import re
import sqlite3
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Literal, TypedDict
from uuid import uuid4

from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.graph import END, START, StateGraph
from langgraph.types import interrupt

from app.agents.tools import call_tool
from app.config import get_settings
from app.db.store import get_store
from app.events import BUS
from app.fixtures.roles import detect_role
from app.llm import offline
from app.schemas import (
    Candidate,
    ChatMessage,
    ChatStep,
    Claim,
    Evidence,
    Reason,
    ScreeningQuestion,
    SkillItem,
    TimelineItem,
)
from app.timeutil import stamp

log = logging.getLogger("risecrew.graph")


class HiringState(TypedDict, total=False):
    prompt: str
    draft_plan: dict[str, Any]
    draft_source: str
    run_id: str
    opening_id: str
    title: str
    location: str
    salary: str
    job_type: str
    plan: list[dict[str, str]]
    summary: str
    skills: list[dict[str, str]]
    candidates: list[dict[str, Any]]
    questions: list[dict[str, str]]
    chat: list[dict[str, Any]]
    activity_ids: list[str]
    sources: dict[str, str]
    graph_status: str
    pending_approval: dict[str, Any] | None
    last_decision: dict[str, Any] | None
    work_test: dict[str, Any] | None


def _emit(state: HiringState, agent: str, text: str, tool: str | None = None, source: str | None = None) -> None:
    BUS.emit(agent=agent, text=text, tool=tool, job_id=state.get("opening_id") or state.get("run_id"), source=source)


def _chat(state: HiringState, agent: str, text: str, **extra: Any) -> list[dict[str, Any]]:
    msg = ChatMessage(
        id=f"m-{uuid4().hex[:8]}",
        from_=agent,  # type: ignore[arg-type]
        text=text,
        think=int(extra.pop("think", 400)),
        steps=extra.get("steps"),
        chips=extra.get("chips"),
    )
    # ChatMessage uses alias "from"
    return list(state.get("chat") or []) + [msg.model_dump(by_alias=True)]


def _save(state: HiringState) -> None:
    store = get_store()
    job_id = state.get("opening_id") or state.get("run_id")
    if not job_id:
        return
    workspace = {
        "openingId": job_id,
        "request": state.get("prompt") or "",
        "chat": state.get("chat") or [],
        "skills": state.get("skills") or [],
        "candidates": state.get("candidates") or [],
        "questions": state.get("questions") or [],
        "sources": state.get("sources") or {},
    }
    store.update_job(
        job_id,
        {
            "title": state.get("title") or "New hire",
            "location": state.get("location") or "",
            "salary": state.get("salary") or "Not set",
            "type": state.get("job_type") or "Full time · On site",
            "skills": [s.get("skill") for s in (state.get("skills") or []) if isinstance(s, dict)],
            "workspace": workspace,
            "graph_status": state.get("graph_status") or "running",
            "pending_approval": state.get("pending_approval"),
            "request_text": state.get("prompt") or "",
        },
    )


def _agent(value: Any) -> str:
    """LLMs sometimes write "Scout" or "Proof agent"; map it to a known agent id."""
    text = str(value or "").lower()
    return next((a for a in ("scout", "proof", "rise", "captain") if a in text), "captain")


def captain_plan(state: HiringState) -> HiringState:
    prompt = state.get("prompt") or ""
    _emit(state, "captain", "Reading the owner's request and drafting a plan", tool="LangGraph")
    draft = state.get("draft_plan")
    result = {"plan": draft, "source": state.get("draft_source") or "demo"} if draft else call_tool("llm.plan_hire", prompt=prompt)
    plan = result.get("plan") or {}
    source = result.get("source") or "demo"
    steps = plan.get("plan") or []
    chat = _chat(
        state,
        "captain",
        plan.get("summary")
        or "Got it. Here is my plan for this hire. I will stop and ask you before anything is sent to candidates.",
        think=900,
        steps=[ChatStep(agent=_agent(s.get("agent")), label=str(s.get("label", ""))).model_dump() for s in steps if isinstance(s, dict)],
    )
    pending = {
        "type": "plan",
        "message": "Should I start this plan and look for candidates? Nothing is sent until you approve.",
        "plan": steps,
    }
    out: HiringState = {
        **state,
        "title": plan.get("title") or "New hire",
        "location": plan.get("location") or "",
        "salary": plan.get("salary") or "Not set",
        "job_type": plan.get("type") or "Full time · On site",
        "plan": steps,
        "summary": plan.get("summary") or "",
        "must_have_seed": plan.get("must_have") or [],  # type: ignore[typeddict-unknown-key]
        "good_to_have_seed": plan.get("good_to_have") or [],  # type: ignore[typeddict-unknown-key]
        "role_family": plan.get("role_family") or detect_role(prompt).id,
        "chat": chat,
        "sources": {**(state.get("sources") or {}), "llm": source},
        "graph_status": "needs_approval",
        "pending_approval": pending,
    }
    store = get_store()
    store.update_job(
        out["opening_id"],
        {"status": "active", "tone": "captain"},
    )
    _save(out)
    _emit(out, "captain", "Made a plan and paused for your approval", tool="LangGraph", source=source)
    return out


def wait_plan_approval(state: HiringState) -> HiringState:
    payload = state.get("pending_approval") or {
        "type": "plan",
        "message": "Should I start this plan and look for candidates?",
    }
    decision = interrupt(payload)
    if isinstance(decision, str):
        decision = {"decision": decision}
    decision = decision or {}
    if decision.get("decision") == "reject":
        chat = _chat(state, "captain", "Understood. I stopped the plan. Tell me how you want to change it and we can start again.")
        out: HiringState = {**state, "graph_status": "rejected", "pending_approval": None, "last_decision": decision, "chat": chat}
        _save(out)
        _emit(out, "captain", "Owner rejected the plan. Hiring run stopped.")
        return out
    chat = _chat(state, "owner", decision.get("note") or "Approved the plan. Please continue.")
    chat = chat + _chat({**state, "chat": chat}, "captain", "Thank you. Scout will build the checklist and look for people now.")
    out = {**state, "graph_status": "running", "pending_approval": None, "last_decision": decision, "chat": chat}
    _save(out)
    _emit(out, "owner", "Approved the hiring plan")
    return out


def route_after_plan(state: HiringState) -> Literal["scout_checklist", "end"]:
    return "end" if state.get("graph_status") == "rejected" else "scout_checklist"


def scout_checklist(state: HiringState) -> HiringState:
    _emit(state, "scout", "Building the skills checklist", tool="Gemini")
    plan_blob = {
        "title": state.get("title"),
        "location": state.get("location"),
        "must_have": state.get("must_have_seed") if "must_have_seed" in state else [],  # type: ignore[typeddict-item]
        "good_to_have": state.get("good_to_have_seed") if "good_to_have_seed" in state else [],  # type: ignore[typeddict-item]
    }
    result = call_tool("llm.skills_checklist", prompt=state.get("prompt") or "", plan=plan_blob)
    items = result.get("items") or offline.skills_checklist(state.get("prompt") or "", plan_blob)
    source = result.get("source") or "demo"
    chips = [i.get("skill") for i in items if i.get("level") == "Must have"][:4]
    chat = _chat(
        state,
        "scout",
        f"Skills checklist is ready. {sum(1 for i in items if i.get('level') == 'Must have')} must have skills and {sum(1 for i in items if i.get('level') != 'Must have')} good to have.",
        think=1200,
        chips=chips,
    )
    out: HiringState = {
        **state,
        "skills": items,
        "chat": chat,
        "sources": {**(state.get("sources") or {}), "checklist": source},
    }
    _save(out)
    _emit(out, "scout", f"Built skills checklist ({len(items)} items)", tool="Gemini", source=source)
    return out


_STOP = {"and", "with", "the", "for", "experience", "years", "year", "strong", "good", "knowledge", "skills", "using", "basic"}


def _skill_hit(skill: str, blob: str) -> bool:
    """A skill like "React (hooks, context)" counts if any key word of it is in the profile."""
    words = [w for w in re.findall(r"[a-z0-9+#.]{3,}", skill.lower()) if w not in _STOP]
    return skill.lower() in blob or any(w.strip(".") in blob for w in words[:3])


def _rank(candidate: Candidate, skills: list[dict[str, str]]) -> Candidate:
    must = [s["skill"] for s in skills if s.get("level") == "Must have"]
    nice = [s["skill"] for s in skills if s.get("level") != "Must have"]
    blob = " ".join([candidate.headline, " ".join(candidate.skills), candidate.experience]).lower()
    hit_must = sum(1 for s in must if _skill_hit(s, blob))
    hit_nice = sum(1 for s in nice if _skill_hit(s, blob))
    total = len(must) + 0.5 * len(nice)
    got = hit_must + 0.5 * hit_nice
    skill_score = int(round(100 * got / total)) if total else candidate.match
    # Live profiles often list few skills, so blend in the search engine's own relevance order.
    score = int(round((skill_score + candidate.match) / 2)) if candidate.data_source == "live" else skill_score
    score = max(55, min(96, score or candidate.match))
    candidate.match = score
    candidate.blind_score = max(score - 4, 50)
    why: list[Reason] = []
    if hit_must:
        why.append(Reason(kind="plus", text=f"Matches {hit_must} of {len(must)} must-have skills"))
    missing = len(must) - hit_must
    if missing > 0:
        why.append(Reason(kind="minus", text=f"{missing} must-have skill(s) not clearly listed"))
    if candidate.city and "surat" in (candidate.city.lower()):
        why.append(Reason(kind="plus", text="Based in or near the job city"))
    candidate.why = why or candidate.why
    return candidate


def scout_search(state: HiringState) -> HiringState:
    title = state.get("title") or "Team member"
    location = state.get("location") or "India"
    tmpl = detect_role(f"{title} {state.get('prompt') or ''}")
    query = tmpl.search_query(title, location)
    _emit(state, "scout", f"Searching for {query}", tool="Crustdata")
    result = call_tool(
        "crustdata.search_people",
        query=query,
        title=title,
        location=location,
        job_id=state["opening_id"],
        limit=6,
    )
    source = result.get("source") or "demo"
    raw = result.get("candidates") or []
    people: list[Candidate] = []
    for item in raw:
        cand = Candidate.model_validate(item)
        cand.data_source = source  # type: ignore[assignment]
        cand = _rank(cand, state.get("skills") or [])
        cand.job_id = state["opening_id"]
        cand.timeline = [
            TimelineItem(agent="scout", text=f"Found {cand.name.split()[0]} and matched the skills checklist", time=stamp())
        ]
        people.append(cand)
    try:
        from app.student_portal import matching_candidates

        have = {c.id for c in people}
        extras = matching_candidates(title, state.get("skills") or [], location, state["opening_id"])
        for extra in extras:
            if extra.id not in have:
                people.append(extra)
                have.add(extra.id)
    except Exception:
        import logging

        logging.getLogger("risecrew").exception("registered student merge failed")
    people.sort(key=lambda c: c.match, reverse=True)
    store = get_store()
    for c in people:
        store.upsert_candidate(c)
    chat = _chat(
        state,
        "scout",
        f"Found {len(people)} people{' via Crustdata' if source == 'live' else ' (demo shortlist — add a Crustdata key for a live search)'}. Ranked list is in the Candidates tab.",
        think=1500,
    )
    out: HiringState = {
        **state,
        "candidates": [c.model_dump(by_alias=True) for c in people],
        "chat": chat,
        "sources": {**(state.get("sources") or {}), "crustdata": source},
    }
    _save(out)
    label = "live Crustdata search" if source == "live" else "demo candidate shortlist"
    _emit(out, "scout", f"Found {len(people)} people using the {label}", tool="Crustdata", source=source)
    return out


def scout_questions(state: HiringState) -> HiringState:
    _emit(state, "scout", "Writing screening questions", tool="Gemini")
    result = call_tool("llm.screening_questions", title=state.get("title") or "Team member", skills=state.get("skills") or [])
    questions = result.get("questions") or []
    source = result.get("source") or "demo"
    out: HiringState = {
        **state,
        "questions": questions,
        "sources": {**(state.get("sources") or {}), "questions": source},
    }
    _save(out)
    _emit(out, "scout", f"Wrote {len(questions)} screening questions", tool="Gemini", source=source)
    return out


def proof_verify(state: HiringState) -> HiringState:
    people = [Candidate.model_validate(c) for c in (state.get("candidates") or [])]
    # Keep live Olostep use small and fast: top 3 people, 2 claims each, 2 results per search.
    top = people[:3]
    tmpl = detect_role(f"{state.get('title') or ''} {state.get('prompt') or ''}")
    _emit(state, "proof", f"Checking claims for the top {len(top)} candidates against {', '.join(tmpl.evidence_sources[:3]) or 'public sources'}", tool="Olostep")
    sources: list[str] = []
    updated: list[Candidate] = []
    false_notes: list[str] = []
    verified_notes: list[str] = []
    store = get_store()
    role_id = state.get("role_family") or tmpl.id
    top_ids = {c.id for c in top}
    # One key claim per top candidate, searched in parallel so a slow web search
    # does not hold up the owner for minutes.
    claims_by_cand = {
        c.id: offline.extract_claims(c.name, c.headline, c.skills, c.experience, role_id)[:1] for c in top
    }
    jobs = [(c.id, claim, tmpl.evidence_query(c.name, claim)) for c in top for claim in claims_by_cand[c.id]]

    def _search(query: str) -> dict[str, Any]:
        return call_tool(
            "olostep.search_web",
            query=query,
            limit=2,
            scrape=True,
            include_domains=list(tmpl.evidence_domains) or None,
        )

    with ThreadPoolExecutor(max_workers=max(1, len(jobs))) as pool:
        found = dict(zip([(cid, claim) for cid, claim, _ in jobs], pool.map(_search, [q for _, _, q in jobs])))

    for cand in people:
        if cand.id not in top_ids:
            updated.append(cand)
            continue
        claims_text = claims_by_cand.get(cand.id) or []
        checked: list[Claim] = []
        evidence: list[Evidence] = []
        for claim in claims_text:
            search = found.get((cand.id, claim)) or {}
            source = search.get("source") or "demo"
            sources.append(source)
            pages = search.get("pages") or []
            page = pages[0] if pages else {}
            url = page.get("url") or ""
            md = page.get("markdown") or page.get("snippet") or ""
            verdict_wrap = call_tool("llm.judge_claim", claim=claim, evidence_text=md or page.get("snippet") or "", url=url)
            verdict = verdict_wrap.get("verdict") or {}
            status = verdict.get("status") or page.get("status") or "unclear"
            if status not in {"verified", "unclear", "false"}:
                status = "unclear"
            ev_text = verdict.get("evidence") or page.get("snippet") or "No public source found. Ask in the interview."
            checked.append(
                Claim(
                    claim=claim,
                    evidence=ev_text,
                    status=status,
                    source=source,
                    url=url or None,
                    snippet=(page.get("snippet") or "")[:300] or None,
                )
            )
            if url:
                facts = verdict.get("facts") or ([page.get("snippet")] if page.get("snippet") else [])
                evidence.append(
                    Evidence(
                        url=url,
                        title=page.get("title") or "Public page",
                        facts=[str(f) for f in facts if f][:4],
                        checked=stamp(),
                        source=source,
                    )
                )
            store.insert_claim(
                {
                    "id": f"{cand.id}-{uuid4().hex[:6]}",
                    "candidate_id": cand.id,
                    "job_id": state.get("opening_id"),
                    "claim": claim,
                    "evidence": ev_text,
                    "status": status,
                    "evidence_url": url,
                    "snippet": (page.get("snippet") or "")[:300],
                    "source": source,
                }
            )
        cand.claims = checked
        if evidence:
            cand.evidence = evidence
        flags = {c.status for c in checked}
        badges = list(cand.badges)
        if "false" in flags and "1 claim false" not in badges:
            badges.append("1 claim false")
            false_notes.append(cand.name)
        elif "verified" in flags and "Claim verified" not in badges:
            badges.append("Claim verified")
            verified_notes.append(cand.name)
        cand.badges = badges
        cand.timeline = list(cand.timeline) + [
            TimelineItem(agent="proof", text="Checked portfolio and public work with Olostep", time=stamp())
        ]
        store.upsert_candidate(cand)
        updated.append(cand)

    mixed_source = "live" if sources and all(s == "live" for s in sources) else ("live" if "live" in sources else "demo")
    v_count = sum(1 for c in updated for cl in c.claims if cl.status == "verified")
    u_count = sum(1 for c in updated for cl in c.claims if cl.status == "unclear")
    f_count = sum(1 for c in updated for cl in c.claims if cl.status == "false")
    line = f"Checked the top {len(top)} with Olostep. {v_count} claims verified, {u_count} unclear, {f_count} false."
    if mixed_source == "demo":
        line += " (demo evidence — add an Olostep key for live page checks)."
    chat = _chat(state, "proof", line, think=1600)
    out: HiringState = {
        **state,
        "candidates": [c.model_dump(by_alias=True) for c in updated],
        "chat": chat,
        "sources": {**(state.get("sources") or {}), "olostep": mixed_source},
        "graph_status": "needs_approval",
        "pending_approval": {
            "type": "shortlist",
            "message": f"Should I send a work test to the top {min(5, len(updated))} candidates? Nothing goes out until you approve.",
        },
    }
    _save(out)
    _emit(out, "proof", line, tool="Olostep", source=mixed_source)
    return out


def wait_shortlist_approval(state: HiringState) -> HiringState:
    payload = state.get("pending_approval") or {
        "type": "shortlist",
        "message": "Should I send the work test to the top candidates?",
    }
    decision = interrupt(payload)
    if isinstance(decision, str):
        decision = {"decision": decision}
    decision = decision or {}
    if decision.get("decision") == "reject":
        chat = _chat(state, "captain", "Okay, I will not send the work test. The shortlist stays in the Hiring Board for you to review.")
        out: HiringState = {**state, "graph_status": "done", "pending_approval": None, "last_decision": decision, "chat": chat}
        _save(out)
        _emit(out, "captain", "Owner declined sending the work test. Shortlist is ready to review.")
        return out
    tmpl = detect_role(f"{state.get('title') or ''} {state.get('prompt') or ''}")
    raw = decision.get("note") or tmpl.default_work_notes
    result = call_tool("llm.format_work_test", raw=raw, title=state.get("title") or tmpl.default_title)
    task = result.get("task") or offline.format_work_test(raw, state.get("title") or tmpl.default_title)
    source = result.get("source") or "demo"
    store = get_store()
    store.upsert_work_test(
        {
            "id": f"wt-{state['opening_id']}",
            "job_id": state["opening_id"],
            "candidate_id": None,
            "raw": raw,
            "formatted": task,
        }
    )
    # Move top 5 to worktest stage
    people = [Candidate.model_validate(c) for c in (state.get("candidates") or [])]
    top_ids = {c.id for c in people[:5]}
    for cand in people:
        if cand.id in top_ids and cand.stage == "sourced":
            cand.stage = "worktest"
            cand.badges = list(dict.fromkeys([*cand.badges, "Test pending"]))
            store.upsert_candidate(cand)
    chat = _chat(state, "owner", decision.get("note") or "Approved sending the work test.")
    chat = _chat({**state, "chat": chat}, "captain", "Work test is ready and marked for the top candidates. You can review it in Work test, and Proof can grade a submission next.")
    out = {
        **state,
        "candidates": [c.model_dump(by_alias=True) for c in people],
        "chat": chat,
        "work_test": task,
        "graph_status": "done",
        "pending_approval": None,
        "last_decision": decision,
        "sources": {**(state.get("sources") or {}), "work_test": source},
    }
    _save(out)
    _emit(out, "captain", "Owner approved the work test. The shortlist is on the Hiring Board.", tool="LangGraph", source=source)
    return out


_CHECKPOINTER: SqliteSaver | None = None
_CHECKPOINTER_CONN: sqlite3.Connection | None = None
_GRAPH = None


def get_checkpointer() -> SqliteSaver:
    global _CHECKPOINTER, _CHECKPOINTER_CONN
    if _CHECKPOINTER is None:
        path = get_settings().checkpoint_file
        path.parent.mkdir(parents=True, exist_ok=True)
        _CHECKPOINTER_CONN = sqlite3.connect(str(path), check_same_thread=False)
        _CHECKPOINTER = SqliteSaver(_CHECKPOINTER_CONN)
        # Some versions require setup() to create tables
        setup = getattr(_CHECKPOINTER, "setup", None)
        if callable(setup):
            setup()
    return _CHECKPOINTER


def build_graph():
    g = StateGraph(HiringState)
    g.add_node("captain_plan", captain_plan)
    g.add_node("wait_plan_approval", wait_plan_approval)
    g.add_node("scout_checklist", scout_checklist)
    g.add_node("scout_search", scout_search)
    g.add_node("scout_questions", scout_questions)
    g.add_node("proof_verify", proof_verify)
    g.add_node("wait_shortlist_approval", wait_shortlist_approval)
    g.add_edge(START, "captain_plan")
    g.add_edge("captain_plan", "wait_plan_approval")
    g.add_conditional_edges("wait_plan_approval", route_after_plan, {"scout_checklist": "scout_checklist", "end": END})
    g.add_edge("scout_checklist", "scout_search")
    g.add_edge("scout_search", "scout_questions")
    g.add_edge("scout_questions", "proof_verify")
    g.add_edge("proof_verify", "wait_shortlist_approval")
    g.add_edge("wait_shortlist_approval", END)
    return g.compile(checkpointer=get_checkpointer())


def get_graph():
    global _GRAPH
    if _GRAPH is None:
        _GRAPH = build_graph()
    return _GRAPH


def reset_graph() -> None:
    global _GRAPH, _CHECKPOINTER, _CHECKPOINTER_CONN
    _GRAPH = None
    if _CHECKPOINTER_CONN is not None:
        try:
            _CHECKPOINTER_CONN.close()
        except Exception:  # noqa: BLE001
            pass
    _CHECKPOINTER = None
    _CHECKPOINTER_CONN = None
