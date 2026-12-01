from fastapi import APIRouter, HTTPException

from app.agents.runner import start_hiring_run
from app.schemas import RecentRun, StartRunRequest, StartRunResponse
from app.services import recent_runs

router = APIRouter()


@router.get("/runs/recent", response_model=list[RecentRun])
def get_recent_runs():
    return recent_runs()


@router.post("/runs", response_model=StartRunResponse)
def start_run(body: StartRunRequest):
    prompt = (body.prompt or "").strip()
    if not prompt:
        raise HTTPException(400, "Please describe the role you want to hire, in one or two sentences.")
    if len(prompt) > 2000:
        raise HTTPException(400, "Please keep the hire request under 2,000 characters.")
    run_id = start_hiring_run(prompt)
    return StartRunResponse(run_id=run_id)
