from typing import Literal

from fastapi import APIRouter, HTTPException

from app import pipeline
from app.schemas import CamelModel, Candidate

router = APIRouter()


class PersonIn(CamelModel):
    id: str
    name: str
    email: str | None = None


class SendTestsIn(CamelModel):
    role: str
    task: dict
    candidates: list[PersonIn]
    job_id: str | None = None
    hours: int = 48


class SubmitIn(CamelModel):
    repo_url: str
    doc_name: str = ""
    doc_text: str = ""


class RoundIn(CamelModel):
    candidate_id: str
    kind: Literal["technical", "hr"]
    date: str
    time: str
    meet_url: str
    name: str
    role: str
    email: str = ""


class RoundResultIn(CamelModel):
    candidate_id: str
    kind: Literal["technical", "hr"]
    result: Literal["pass", "fail"]
    note: str = ""


class CompanyIn(CamelModel):
    name: str = ""
    logo: str = ""
    address: str = ""
    hr_name: str = ""


class ContactIn(CamelModel):
    github: str | None = None
    linkedin: str | None = None
    cv: str | None = None
    email: str | None = None
    whatsapp: str | None = None


class OfferIn(CamelModel):
    candidate_id: str
    name: str
    email: str = ""
    role: str
    letter: str


class JoinedIn(CamelModel):
    candidate_id: str


class ReviewIn(CamelModel):
    candidate_id: str | None = None
    token: str | None = None


@router.get("/company")
def read_company():
    return pipeline.get_company()


@router.put("/company")
def write_company(body: CompanyIn):
    return pipeline.save_company(body.model_dump(by_alias=True))


@router.post("/hiring/tests/send")
def send_tests(body: SendTestsIn):
    if not body.candidates:
        raise HTTPException(400, "Pick at least one candidate")
    return pipeline.send_tests(
        role=body.role,
        task=body.task,
        people=[p.model_dump() for p in body.candidates],
        job_id=body.job_id,
        hours=body.hours,
    )


@router.get("/public/tests/{token}")
def public_test(token: str):
    row = pipeline.get_assignment(token)
    if not row:
        raise HTTPException(404, "This submit link is not valid")
    public = dict(row)
    public.pop("review", None)
    return public


@router.post("/public/tests/{token}/submit")
def public_submit(token: str, body: SubmitIn):
    if not body.repo_url.strip():
        raise HTTPException(400, "Add a GitHub repository link")
    row = pipeline.submit_assignment(token, repo_url=body.repo_url, doc_name=body.doc_name, doc_text=body.doc_text)
    if not row:
        raise HTTPException(404, "This submit link is not valid")
    return {"ok": True, "status": row["status"]}


@router.post("/hiring/review")
def review(body: ReviewIn):
    row = pipeline.review_assignment(candidate_id=body.candidate_id, token=body.token)
    if not row:
        raise HTTPException(404, "No submission to review")
    return row


@router.post("/hiring/reminders/run")
def reminders():
    items = pipeline.run_due_reminders()
    return {"sent": len(items), "previews": items}


@router.post("/hiring/rounds")
def schedule(body: RoundIn):
    return pipeline.schedule_round(
        candidate_id=body.candidate_id,
        kind=body.kind,
        date=body.date,
        time=body.time,
        meet_url=body.meet_url,
        name=body.name,
        role=body.role,
        email=body.email,
    )


@router.post("/hiring/rounds/result")
def round_result(body: RoundResultIn):
    row = pipeline.mark_round(candidate_id=body.candidate_id, kind=body.kind, result=body.result, note=body.note)
    if not row:
        raise HTTPException(404, "Schedule that round first")
    return row


@router.post("/hiring/offer/send")
def offer(body: OfferIn):
    return pipeline.send_offer(
        candidate_id=body.candidate_id,
        name=body.name,
        email=body.email,
        role=body.role,
        letter=body.letter,
    )


@router.post("/hiring/joined")
def joined(body: JoinedIn):
    if not pipeline.mark_joined(body.candidate_id):
        raise HTTPException(404, "Unknown candidate")
    return {"ok": True}


@router.get("/hiring/inbox")
def inbox():
    return pipeline.inbox()


@router.post("/candidates/{cand_id}/contact", response_model=Candidate)
def contact(cand_id: str, body: ContactIn):
    cand = pipeline.save_contact(cand_id, body.model_dump(exclude_unset=True))
    if not cand:
        raise HTTPException(404, "Unknown candidate")
    return cand
