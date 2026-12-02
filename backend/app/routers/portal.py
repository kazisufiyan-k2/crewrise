from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from app import student_portal as portal

router = APIRouter()


class AuthIn(BaseModel):
    email: str
    password: str
    name: str = ""
    role: str = "student"


class ProfileIn(BaseModel):
    name: str | None = None
    skills: list[str] | None = None
    github: str | None = None
    linkedin: str | None = None
    portfolio: str | None = None
    targets: list[str] | None = None
    city: str | None = None
    availability: str | None = None
    salary: str | None = None
    openToWork: bool | None = None
    cvText: str | None = None
    headline: str | None = None
    about: str | None = None
    phone: str | None = None
    education: dict | None = None
    experience: list | None = None
    projects: list | None = None
    certifications: list | None = None
    languages: list[str] | None = None
    savedRoles: list[str] | None = None
    skillLevels: dict | None = None
    workMode: str | None = None


class CvIn(BaseModel):
    name: str = "cv.docx"
    kind: str = "docx"
    text: str = ""
    fileBase64: str = ""


class PolishIn(BaseModel):
    skill: str = ""


class ApplyIn(BaseModel):
    jobId: str


class DecideIn(BaseModel):
    decision: str


def _student(authorization: str | None) -> dict:
    user = portal.user_from_header(authorization)
    if not user:
        raise HTTPException(401, "Student login required.")
    if user["role"] != "student":
        raise HTTPException(403, "Only the student can change this profile.")
    return user


@router.post("/auth/signup")
def signup(body: AuthIn):
    try:
        return portal.signup(email=body.email, password=body.password, name=body.name, role=body.role)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc


@router.post("/auth/login")
def login(body: AuthIn):
    try:
        return portal.login(email=body.email, password=body.password)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc


@router.get("/auth/me")
def me(authorization: str | None = Header(default=None)):
    user = portal.user_from_header(authorization)
    if not user:
        raise HTTPException(401, "Login required.")
    return user


@router.get("/student-portal/profile")
def profile(authorization: str | None = Header(default=None)):
    user = _student(authorization)
    return portal.get_profile(user["id"])


@router.put("/student-portal/profile")
def save_profile(body: ProfileIn, authorization: str | None = Header(default=None)):
    user = _student(authorization)
    try:
        return portal.save_profile(user["id"], body.model_dump(exclude_unset=True))
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc


@router.post("/student-portal/cv")
def save_cv(body: CvIn, authorization: str | None = Header(default=None)):
    user = _student(authorization)
    try:
        return portal.store_cv(user["id"], name=body.name, kind=body.kind, text=body.text, file_b64=body.fileBase64)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc


@router.post("/student-portal/cv/polish")
def polish_cv(body: PolishIn, authorization: str | None = Header(default=None)):
    user = _student(authorization)
    return portal.polish_cv(user["id"], body.skill)


@router.get("/student-portal/cv")
def read_cv(authorization: str | None = Header(default=None)):
    user = _student(authorization)
    return portal.cv_file(user["id"]) or {}


@router.get("/student-portal/shared/{user_id}/cv")
def hr_cv(user_id: str, authorization: str | None = Header(default=None)):
    viewer = portal.user_from_header(authorization)
    if viewer and viewer["role"] == "student":
        raise HTTPException(403, "Students cannot open another student's profile.")
    data = portal.cv_file(user_id, for_hr=True)
    if not data:
        raise HTTPException(404, "No CV is shared yet.")
    return data


@router.post("/student-portal/proof")
def proof(authorization: str | None = Header(default=None)):
    user = _student(authorization)
    return portal.run_proof(user["id"])


@router.get("/student-portal/roles")
def roles(authorization: str | None = Header(default=None)):
    user = _student(authorization)
    return portal.open_roles(user["id"])


@router.post("/student-portal/apply")
def apply(body: ApplyIn, authorization: str | None = Header(default=None)):
    user = _student(authorization)
    try:
        return portal.apply(user["id"], body.jobId)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc


@router.get("/student-portal/applications")
def applications(authorization: str | None = Header(default=None)):
    user = _student(authorization)
    return portal.list_applications(user["id"])


@router.post("/student-portal/applications/{app_id}/offer")
def offer(app_id: str, body: DecideIn, authorization: str | None = Header(default=None)):
    user = _student(authorization)
    try:
        return portal.decide(user["id"], app_id, body.decision)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc


@router.post("/student-portal/applications/{app_id}/withdraw")
def withdraw(app_id: str, authorization: str | None = Header(default=None)):
    user = _student(authorization)
    try:
        return portal.withdraw(user["id"], app_id)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc


@router.get("/student-portal/notifications")
def notifications(authorization: str | None = Header(default=None)):
    user = _student(authorization)
    return portal.notices(user["id"])


@router.get("/student-portal/shared/{user_id}")
def shared(user_id: str, authorization: str | None = Header(default=None)):
    viewer = portal.user_from_header(authorization)
    if viewer and viewer["role"] == "student":
        raise HTTPException(403, "Students cannot open another student's profile.")
    data = portal.shared_for_hr(user_id)
    if not data:
        raise HTTPException(404, "This student is not open to work.")
    return data
