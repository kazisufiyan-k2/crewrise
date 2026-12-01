from fastapi import APIRouter, HTTPException

from app.events import BUS
from app.schemas import StudentMatchRequest, StudentMatchResponse, StudentRewriteRequest, StudentRewriteResponse
from app import student as rise

router = APIRouter()


@router.post("/student/match", response_model=StudentMatchResponse)
def match(body: StudentMatchRequest):
    if not body.resume_text.strip() or not body.job_text.strip():
        raise HTTPException(400, "Resume text and job post are required.")
    data = rise.match_resume(body.resume_text, body.job_text)
    BUS.emit(agent="rise", text=f"Matched a resume with a job post ({data['match']}%)", tool="Gemini", source=data.get("source"))
    return StudentMatchResponse.model_validate(data)


@router.post("/student/rewrite", response_model=StudentRewriteResponse)
def rewrite(body: StudentRewriteRequest):
    if not body.resume_text.strip():
        raise HTTPException(400, "Resume text is required.")
    confirmed = [c.model_dump(by_alias=False) for c in body.confirmed]
    data = rise.rewrite_resume(body.resume_text, body.job_text, confirmed)
    BUS.emit(agent="rise", text="Rewrote a resume with only the skills the student confirmed", tool="Gemini", source=data.get("source"))
    return StudentRewriteResponse.model_validate(data)
