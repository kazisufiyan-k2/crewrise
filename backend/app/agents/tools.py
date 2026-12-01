from __future__ import annotations

from typing import Any

from app.agents.registry import TOOLS, register_tool
from app.integrations import crustdata, olostep
from app.llm import client as llm


@register_tool("crustdata.search_people", "Search people with Crustdata. Falls back to labelled demo results.")
def tool_search_people(query: str, title: str = "", location: str = "", job_id: str = "search", limit: int = 8) -> dict[str, Any]:
    people, source, error = crustdata.search_people(query=query, title=title, location=location, job_id=job_id, limit=limit)
    return {
        "source": source,
        "error": error,
        "candidates": [p.model_dump(by_alias=True) for p in people],
    }


@register_tool("olostep.search_web", "Search the public web with Olostep and optionally scrape each result.")
def tool_search_web(query: str, limit: int = 5, scrape: bool = True, include_domains: list[str] | None = None) -> dict[str, Any]:
    pages, source, error = olostep.search_web(query, limit=limit, scrape=scrape, include_domains=include_domains)
    return {"source": source, "error": error, "pages": pages}


@register_tool("olostep.scrape_url", "Scrape a single URL with Olostep.")
def tool_scrape_url(url: str) -> dict[str, Any]:
    page, source, error = olostep.scrape_url(url)
    return {"source": source, "error": error, "page": page}


@register_tool("llm.plan_hire", "Turn a one-line hire request into a plan and job draft.")
def tool_plan_hire(prompt: str) -> dict[str, Any]:
    plan, source = llm.plan_hire(prompt)
    return {"source": source, "plan": plan}


@register_tool("llm.skills_checklist", "Build a must-have / good-to-have skills checklist.")
def tool_skills(prompt: str, plan: dict[str, Any] | None = None) -> dict[str, Any]:
    items, source = llm.skills_checklist(prompt, plan or {})
    return {"source": source, "items": items}


@register_tool("llm.screening_questions", "Write screening questions for a role.")
def tool_questions(title: str, skills: list[dict[str, str]] | None = None) -> dict[str, Any]:
    qs, source = llm.screening_questions(title, skills or [])
    return {"source": source, "questions": qs}


@register_tool("llm.format_work_test", "Turn rough notes into a structured work test.")
def tool_format_test(raw: str, title: str = "") -> dict[str, Any]:
    task, source = llm.format_work_test(raw, title)
    return {"source": source, "task": task}


@register_tool("llm.grade_submission", "Grade a work-test submission.")
def tool_grade(note: str | None = None, title: str = "") -> dict[str, Any]:
    grade, source = llm.grade_submission(note, title)
    return {"source": source, "grade": grade}


@register_tool("llm.judge_claim", "Judge a resume claim against page text.")
def tool_judge(claim: str, evidence_text: str, url: str = "") -> dict[str, Any]:
    verdict, source = llm.judge_claim(claim, evidence_text, url)
    return {"source": source, "verdict": verdict}


def call_tool(name: str, **kwargs: Any) -> Any:
    if name not in TOOLS:
        raise KeyError(f"Unknown tool '{name}'. Known: {', '.join(TOOLS)}")
    return TOOLS[name].fn(**kwargs)
