from fastapi import APIRouter, HTTPException

from app.agents.runner import resume_hiring_run
from app.schemas import ApprovalRequest, OkResponse, WorkspaceData
from app.services import get_workspace

router = APIRouter()


@router.get("/workspace/{opening_id}", response_model=WorkspaceData)
def workspace(opening_id: str):
    data = get_workspace(opening_id)
    if not data:
        raise HTTPException(404, f"No workspace for {opening_id}")
    return data


@router.post("/workspace/{opening_id}/approval", response_model=OkResponse)
def decide(opening_id: str, body: ApprovalRequest):
    data = get_workspace(opening_id)
    if not data:
        raise HTTPException(404, f"No workspace for {opening_id}")
    if data.graph_status not in {"needs_approval", "running", "planning"} and not data.pending_approval:
        # Idempotent success if already finished
        return OkResponse()
    resume_hiring_run(opening_id, body.decision, body.note)
    return OkResponse()
