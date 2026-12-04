from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        extra="ignore",
    )


AgentId = Literal["captain", "scout", "proof", "rise"]
AgentMood = Literal["idle", "thinking", "working", "happy"]
OpeningStatus = Literal["active", "draft", "paused", "closed"]
BoardStage = Literal[
    "sourced",
    "worktest",
    "test-sent",
    "submitted",
    "verified",
    "ai-reviewed",
    "interview",
    "technical",
    "hr",
    "offer",
    "joined",
]
ClaimStatus = Literal["verified", "unclear", "false"]
SourceKind = Literal["live", "demo"]
ApprovalDecision = Literal["approve", "reject"]


class Reason(CamelModel):
    kind: Literal["plus", "minus", "info"]
    text: str


class Opening(CamelModel):
    id: str
    title: str
    location: str
    type: str = "Full time · On site"
    salary: str = "Not set"
    status: OpeningStatus = "draft"
    candidates: int = 0
    verified: int = 0
    updated: str = "Just now"
    tone: Literal["scout", "proof", "rise", "captain"] = "scout"
    skills: list[str] = Field(default_factory=list)


class OpeningCreate(CamelModel):
    title: str
    location: str
    salary: str = "Not set"


class Claim(CamelModel):
    claim: str
    evidence: str
    status: ClaimStatus
    source: SourceKind | None = None
    url: str | None = None
    snippet: str | None = None


class Evidence(CamelModel):
    url: str
    title: str
    facts: list[str] = Field(default_factory=list)
    checked: str
    source: SourceKind | None = None


class TimelineItem(CamelModel):
    agent: AgentId | Literal["owner"]
    text: str
    time: str


class WorkTestScore(CamelModel):
    score: int = 0
    status: Literal["passed", "pending", "review"] = "pending"
    submitted: str = "Not yet"


class Candidate(CamelModel):
    id: str
    name: str
    initials: str
    city: str
    headline: str
    experience: str
    match: int
    blind_score: int
    stage: BoardStage = "sourced"
    source: Literal["Crustdata", "Resume upload", "RiseCrew"] = "Crustdata"
    badges: list[str] = Field(default_factory=list)
    skills: list[str] = Field(default_factory=list)
    why: list[Reason] = Field(default_factory=list)
    claims: list[Claim] = Field(default_factory=list)
    evidence: list[Evidence] = Field(default_factory=list)
    work_test: WorkTestScore | None = None
    timeline: list[TimelineItem] = Field(default_factory=list)
    hue: int = 262
    job_id: str | None = None
    data_source: SourceKind | None = None
    github: str | None = None
    linkedin: str | None = None
    cv: str | None = None
    email: str | None = None
    whatsapp: str | None = None


class ChatStep(CamelModel):
    label: str
    agent: AgentId


class ChatMessage(CamelModel):
    id: str
    from_: AgentId | Literal["owner"] = Field(alias="from")
    text: str
    steps: list[ChatStep] | None = None
    chips: list[str] | None = None
    think: int = 400


class SkillItem(CamelModel):
    skill: str
    level: Literal["Must have", "Good to have"] = "Must have"
    why: str = ""


class ScreeningQuestion(CamelModel):
    q: str
    checks: str
    type: Literal["Practical", "Experience", "Situation"] = "Practical"


class ActivityItem(CamelModel):
    id: str
    agent: AgentId | Literal["owner"]
    text: str
    time: str
    tool: str | None = None
    job_id: str | None = None
    source: SourceKind | None = None


class RecentRun(CamelModel):
    id: str
    title: str
    status: Literal["Needs approval", "Running", "Done"]
    agent: AgentId = "captain"
    time: str


class WorkTask(CamelModel):
    title: str
    goal: str
    steps: list[str] = Field(default_factory=list)
    deliverable: str
    time: str
    rubric: list[dict[str, Any]] = Field(default_factory=list)


class GradeCheck(CamelModel):
    ok: bool | Literal["warn"]
    text: str


class GradeResult(CamelModel):
    score: int
    checks: list[GradeCheck] = Field(default_factory=list)
    reasons: list[Reason] = Field(default_factory=list)
    source: SourceKind | None = None


class OfficeAction(CamelModel):
    label: str
    href: str


class OfficeDesk(CamelModel):
    agent: AgentId
    task: str
    progress: int = 0
    mood: AgentMood = "idle"
    tool: str = ""
    step: int = 1
    steps: int = 1
    step_label: str = ""
    last_result: str = ""
    action: OfficeAction | None = None


class EvalSampleRow(CamelModel):
    name: str
    agent: int
    manual: int


class WorkspaceData(CamelModel):
    opening_id: str
    request: str
    chat: list[ChatMessage] = Field(default_factory=list)
    skills: list[SkillItem] = Field(default_factory=list)
    candidates: list[Candidate] = Field(default_factory=list)
    questions: list[ScreeningQuestion] = Field(default_factory=list)
    activity: list[ActivityItem] = Field(default_factory=list)
    pending_approval: dict[str, Any] | None = None
    graph_status: str = "idle"
    sources: dict[str, SourceKind] = Field(default_factory=dict)
    title: str | None = None
    location: str | None = None
    salary: str | None = None


class StartRunRequest(CamelModel):
    prompt: str


class StartRunResponse(CamelModel):
    run_id: str


class ApprovalRequest(CamelModel):
    decision: ApprovalDecision
    note: str | None = None


class OkResponse(CamelModel):
    ok: Literal[True] = True


class FormatWorkTestRequest(CamelModel):
    raw: str


class GradeRequest(CamelModel):
    candidate_id: str
    submission_text: str | None = None


class MoveRequest(CamelModel):
    candidate_id: str
    stage: BoardStage


class OfficeResponse(CamelModel):
    desks: list[OfficeDesk]
    eval_sample: list[EvalSampleRow]


class StudentSkillResult(CamelModel):
    skill_id: str
    name: str
    importance: Literal["must", "nice"] = "must"
    status: Literal["matched", "unclear", "missing"]
    reason: str
    evidence: str | None = None


class StudentMatchRequest(CamelModel):
    resume_text: str
    job_text: str


class StudentMatchResponse(CamelModel):
    match: int
    results: list[StudentSkillResult]
    source: SourceKind = "demo"


class StudentAddition(CamelModel):
    skill_id: str
    proof: str = ""


class StudentRewriteRequest(CamelModel):
    resume_text: str
    job_text: str
    confirmed: list[StudentAddition] = Field(default_factory=list)


class StudentRewriteResponse(CamelModel):
    match: int
    after_text: str
    added: list[str] = Field(default_factory=list)
    source: SourceKind = "demo"


class AgentRunRequest(CamelModel):
    input: dict[str, Any] = Field(default_factory=dict)
    job_id: str | None = None


class AgentRunResponse(CamelModel):
    agent: str
    result: dict[str, Any]
    source: SourceKind = "demo"
    events: list[ActivityItem] = Field(default_factory=list)


class ResumeGraphRequest(CamelModel):
    thread_id: str
    decision: ApprovalDecision | None = None
    note: str | None = None
    value: Any = None


class Submission(CamelModel):
    candidate: str
    candidate_id: str
    submitted: str
    time_taken: str
    files: list[dict[str, str]] = Field(default_factory=list)
    note: str = ""
