from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Callable


@dataclass
class ToolSpec:
    name: str
    description: str
    fn: Callable[..., Any]


@dataclass
class AgentSpec:
    name: str
    role: str
    description: str
    tools: list[str] = field(default_factory=list)
    prompt: str = ""


TOOLS: dict[str, ToolSpec] = {}
AGENTS: dict[str, AgentSpec] = {}


def register_tool(name: str, description: str):
    def deco(fn: Callable[..., Any]) -> Callable[..., Any]:
        TOOLS[name] = ToolSpec(name=name, description=description, fn=fn)
        return fn

    return deco


def register_agent(spec: AgentSpec) -> AgentSpec:
    AGENTS[spec.name] = spec
    return spec


def get_agent(name: str) -> AgentSpec:
    if name not in AGENTS:
        raise KeyError(f"Unknown agent '{name}'. Known: {', '.join(AGENTS)}")
    return AGENTS[name]


def list_agents() -> list[dict[str, Any]]:
    return [
        {
            "name": a.name,
            "role": a.role,
            "description": a.description,
            "tools": a.tools,
        }
        for a in AGENTS.values()
    ]


# Built-in crew. Hiring is one workflow on top of this registry, so a later
# non-hiring agent can be added with register_agent + tools.
register_agent(
    AgentSpec(
        name="captain",
        role="Manager Agent",
        description="Turns an owner's request into a plan, assigns work, and stops for approval.",
        tools=["llm.plan_hire"],
        prompt="You are Captain, the manager of the RiseCrew hiring crew. Plan clearly and never act without owner approval on big steps.",
    )
)
register_agent(
    AgentSpec(
        name="scout",
        role="Recruiter Agent",
        description="Builds a skills checklist, finds people, and writes screening questions and work tests.",
        tools=["crustdata.search_people", "llm.skills_checklist", "llm.screening_questions", "llm.format_work_test"],
        prompt="You are Scout, a recruiter for small Indian businesses. Be practical and specific.",
    )
)
register_agent(
    AgentSpec(
        name="proof",
        role="Verifier Agent",
        description="Checks resume claims against public evidence and grades work tests.",
        tools=["olostep.search_web", "olostep.scrape_url", "llm.judge_claim", "llm.grade_submission"],
        prompt="You are Proof. Never invent evidence. If a public page does not support a claim, mark it unclear or false.",
    )
)
register_agent(
    AgentSpec(
        name="rise",
        role="Career Coach Agent",
        description="Matches a student resume to a job post and rewrites only confirmed skills.",
        tools=["llm.match_resume", "llm.rewrite_resume"],
        prompt="You are Rise. Help students honestly. Never add a skill the student did not confirm.",
    )
)
