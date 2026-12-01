from fastapi import APIRouter, HTTPException

from app.agents.registry import list_agents
from app.agents.runner import resume_hiring_run, run_agent
from app.schemas import AgentRunRequest, AgentRunResponse, OkResponse, ResumeGraphRequest

router = APIRouter()


@router.get("/agents")
def agents():
    return {"agents": list_agents()}


@router.post("/agents/{name}/run", response_model=AgentRunResponse)
def run(name: str, body: AgentRunRequest):
    try:
        return run_agent(name, body.input or {}, job_id=body.job_id)
    except KeyError as exc:
        raise HTTPException(404, str(exc)) from exc


@router.post("/agents/hiring/resume", response_model=OkResponse)
def resume(body: ResumeGraphRequest):
    decision = body.decision or "approve"
    resume_hiring_run(body.thread_id, decision, body.note)
    return OkResponse()
