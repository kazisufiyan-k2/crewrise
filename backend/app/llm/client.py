from __future__ import annotations

import json
import logging
import re
from typing import Any, Callable

from app.config import get_settings
from app.llm import offline

log = logging.getLogger("risecrew.llm")

Source = str  # "live" | "demo"


def llm_status() -> dict[str, Any]:
    s = get_settings()
    return {
        "gemini": bool(s.gemini_api_key),
        "groq": bool(s.groq_api_key),
        "primary": "gemini" if s.gemini_api_key else ("groq" if s.groq_api_key else "offline"),
    }


def _strip_fence(text: str) -> str:
    t = (text or "").strip()
    t = re.sub(r"^```(?:json)?\s*", "", t)
    t = re.sub(r"\s*```$", "", t)
    return t.strip()


def _parse_json(text: str) -> dict[str, Any] | list[Any]:
    raw = _strip_fence(text)
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        start = raw.find("{")
        end = raw.rfind("}")
        if start >= 0 and end > start:
            return json.loads(raw[start : end + 1])
        start = raw.find("[")
        end = raw.rfind("]")
        if start >= 0 and end > start:
            return json.loads(raw[start : end + 1])
        raise


def _gemini(prompt: str, schema: dict[str, Any] | None) -> str:
    from google import genai
    from google.genai import types

    s = get_settings()
    # Fail fast (one try, 25 s) so a busy model falls back to Groq instead of stalling the demo.
    client = genai.Client(
        api_key=s.gemini_api_key,
        http_options=types.HttpOptions(timeout=25_000, retry_options=types.HttpRetryOptions(attempts=1)),
    )
    config: dict[str, Any] = {"response_mime_type": "application/json"}
    if schema:
        config["response_json_schema"] = schema
    response = client.models.generate_content(
        model=s.gemini_model,
        contents=prompt,
        config=config,
    )
    text = getattr(response, "text", None) or ""
    if not text:
        raise RuntimeError("Gemini returned an empty response")
    return text


def _groq(prompt: str) -> str:
    from groq import Groq

    s = get_settings()
    client = Groq(api_key=s.groq_api_key, timeout=25.0, max_retries=1)
    completion = client.chat.completions.create(
        model=s.groq_model,
        temperature=0.2,
        messages=[
            {
                "role": "system",
                "content": "You are a careful hiring assistant for small businesses in India. Reply with valid JSON only. No markdown.",
            },
            {"role": "user", "content": prompt},
        ],
        response_format={"type": "json_object"},
    )
    text = completion.choices[0].message.content or ""
    if not text:
        raise RuntimeError("Groq returned an empty response")
    return text


def complete_json(
    prompt: str,
    *,
    schema: dict[str, Any] | None = None,
    fallback: Callable[[], dict[str, Any] | list[Any]] | dict[str, Any] | list[Any] | None = None,
) -> tuple[Any, Source]:
    """Try Gemini, then Groq, then a deterministic fallback.

    Always returns (data, source) where source is 'live' or 'demo'.
    Never raises because of a missing key or a provider error.
    """
    s = get_settings()
    errors: list[str] = []
    if s.gemini_api_key:
        try:
            return _parse_json(_gemini(prompt, schema)), "live"
        except Exception as exc:  # noqa: BLE001
            errors.append(f"gemini: {exc}")
            log.warning("Gemini failed, trying Groq / offline: %s", exc)
    if s.groq_api_key:
        try:
            # Groq has no schema option, so spell out the keys we need in the prompt.
            groq_prompt = f"{prompt}\nReturn JSON that matches this JSON schema exactly (same keys):\n{json.dumps(schema)}" if schema else prompt
            return _parse_json(_groq(groq_prompt)), "live"
        except Exception as exc:  # noqa: BLE001
            errors.append(f"groq: {exc}")
            log.warning("Groq failed, using offline fallback: %s", exc)
    if callable(fallback):
        data = fallback()
    elif fallback is not None:
        data = fallback
    else:
        data = {"ok": False, "error": "No LLM available", "notes": errors}
    return data, "demo"


def plan_hire(prompt: str) -> tuple[dict[str, Any], Source]:
    schema = {
        "type": "object",
        "properties": {
            "title": {"type": "string"},
            "location": {"type": "string"},
            "salary": {"type": "string"},
            "type": {"type": "string"},
            "summary": {"type": "string"},
            "must_have": {"type": "array", "items": {"type": "string"}},
            "good_to_have": {"type": "array", "items": {"type": "string"}},
            "plan": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "agent": {"type": "string"},
                        "label": {"type": "string"},
                    },
                    "required": ["agent", "label"],
                },
            },
        },
        "required": ["title", "location", "summary", "plan"],
    }
    instruction = f"""You are Captain, the manager agent for RiseCrew, a hiring product for small Indian businesses.
Turn this owner's request into a hiring plan as JSON.
Infer the role family, seniority and location from any field (engineering, design, marketing, sales, HR, accounts, operations, support, or other).
Use rupees if a salary is mentioned. Keep location specific (city, state, or remote).
Agents you may assign: scout (builds the skills checklist and finds candidates), proof (checks claims and grades the work test blind), captain (plans, asks the owner for approval, drafts the offer). Write 4 to 6 short steps. Do not assign rise (that agent coaches students). "summary" is one or two plain sentences to the owner about the plan.
Request:
{prompt}
"""
    return complete_json(instruction, schema=schema, fallback=lambda: offline.plan_hire(prompt))


def skills_checklist(prompt: str, plan: dict[str, Any]) -> tuple[list[dict[str, str]], Source]:
    instruction = f"""You are Scout, a recruiter agent. Build a skills checklist for this hire.
Return JSON: {{"items": [{{"skill": "...", "level": "Must have" or "Good to have", "why": "one short reason"}}]}}
Owner request: {prompt}
Plan already drafted: {json.dumps(plan)}
Keep 5 to 8 items. Plain words. No jargon.
"""
    data, source = complete_json(
        instruction,
        fallback=lambda: {"items": offline.skills_checklist(prompt, plan)},
    )
    if isinstance(data, dict):
        items = data.get("items") or data.get("skills") or []
    else:
        items = data
    return items, source


def screening_questions(title: str, skills: list[dict[str, str]]) -> tuple[list[dict[str, str]], Source]:
    instruction = f"""You are Scout. Write 4 screening questions for a {title} role.
Return JSON: {{"questions": [{{"type": "Practical"|"Experience"|"Situation", "q": "...", "checks": "what a good answer shows"}}]}}
Skills: {json.dumps(skills)}
"""
    data, source = complete_json(
        instruction,
        fallback=lambda: {"questions": offline.screening_questions(title, skills)},
    )
    if isinstance(data, dict):
        qs = data.get("questions") or []
    else:
        qs = data
    return qs, source


def format_work_test(raw: str, title: str = "") -> tuple[dict[str, Any], Source]:
    instruction = f"""You are Scout. Turn these rough owner notes into a clear work test for a {title} role.
Return JSON with keys: title, goal, steps (array of strings), deliverable, time, rubric (array of {{item, weight}} with weights summing to 100).
Notes:
{raw}
"""
    data, source = complete_json(instruction, fallback=lambda: offline.format_work_test(raw, title))
    if isinstance(data, list):
        data = {"title": title, "goal": raw, "steps": data, "deliverable": "A short write-up", "time": "2 hours", "rubric": []}
    return data, source


def grade_submission(note: str | None, title: str = "") -> tuple[dict[str, Any], Source]:
    instruction = f"""You are Proof, a verifier agent. Grade this work-test submission for a {title} role.
Return JSON: {{"score": 0-100, "checks": [{{"ok": true|false|"warn", "text": "..."}}], "reasons": [{{"kind": "plus"|"minus"|"info", "text": "..."}}]}}
Be fair. Do not invent facts that are not in the notes.
Submission notes:
{note or "(no notes — grade the standard demo GST task conservatively)"}
"""
    data, source = complete_json(instruction, fallback=lambda: offline.grade_submission(note, title))
    return data, source


def review_project(
    *,
    task_title: str = "",
    rubric: list[str] | None = None,
    readme: str = "",
    tree: list[str] | None = None,
    files: list[dict[str, str]] | None = None,
    doc_text: str = "",
    repo_url: str = "",
    repo_error: str = "",
) -> tuple[dict[str, Any], Source]:
    packed = {
        "task_title": task_title,
        "rubric": rubric or [],
        "readme": (readme or "")[:6000],
        "tree": (tree or [])[:80],
        "files": [{"path": f.get("path", ""), "text": (f.get("text") or "")[:2500]} for f in (files or [])[:6]],
        "doc_text": (doc_text or "")[:6000],
        "repo_url": repo_url,
        "repo_error": repo_error,
    }

    def fb() -> dict[str, Any]:
        return offline.review_project(
            task_title=task_title,
            rubric=list(rubric or []),
            readme=readme,
            tree=list(tree or []),
            files=list(files or []),
            doc_text=doc_text,
            repo_url=repo_url,
            repo_error=repo_error,
        )

    instruction = f"""You are Proof, a verifier. Review this work-test submission.
Use only the README, file tree, file text and the uploaded write-up. Do not invent files.
Return JSON:
{{
  "score": 0-100,
  "right": ["what matches the task"],
  "missing": ["what is wrong or missing"],
  "issues": ["code issues, or one line if none"],
  "questions": [{{"q": "interview question about THIS project", "why": "one line on why we ask"}}],
  "summary": "one sentence for the hiring manager"
}}
questions must contain exactly 10 items.
Submission:
{json.dumps(packed)[:12000]}
"""
    data, source = complete_json(instruction, fallback=fb)
    if not isinstance(data, dict):
        data, source = fb(), "demo"
    base = fb()
    data.setdefault("score", base["score"])
    data.setdefault("right", base["right"])
    data.setdefault("missing", base["missing"])
    data.setdefault("issues", base["issues"])
    data.setdefault("summary", base["summary"])
    questions = data.get("questions") if isinstance(data.get("questions"), list) else []
    clean = []
    for item in questions:
        if isinstance(item, dict) and item.get("q"):
            clean.append({"q": str(item["q"]), "why": str(item.get("why") or "Based on this submission.")})
        elif isinstance(item, str) and item.strip():
            clean.append({"q": item.strip(), "why": "Based on this submission."})
    if len(clean) < 10:
        seen = {q["q"] for q in clean}
        for item in base["questions"]:
            if item["q"] not in seen:
                clean.append(item)
            if len(clean) >= 10:
                break
    data["questions"] = clean[:10]
    try:
        data["score"] = max(0, min(100, int(data["score"])))
    except (TypeError, ValueError):
        data["score"] = base["score"]
    data["source"] = source
    return data, source


def judge_claim(claim: str, evidence_text: str, url: str) -> tuple[dict[str, Any], Source]:
    instruction = f"""You are Proof. Decide if this resume claim is supported by the public page text.
Return JSON: {{"status": "verified"|"unclear"|"false", "evidence": "one or two sentences the owner can read", "facts": ["short fact", "..."]}}
- verified: the page clearly supports the claim
- false: the page contradicts the claim
- unclear: not enough public evidence
Claim: {claim}
Page URL: {url}
Page text (may be truncated):
{evidence_text[:6000]}
"""
    def fb() -> dict[str, Any]:
        t = (evidence_text or "").lower()
        c = claim.lower()
        if "preparing" in t and ("cleared" in c or "ca inter" in c):
            return {"status": "false", "evidence": "The public page says the person is still preparing, which conflicts with the resume claim.", "facts": [evidence_text[:180]]}
        tokens = [w for w in re.findall(r"[a-z0-9+]{3,}", c) if w not in {"the", "and", "with", "for", "years"}]
        hits = sum(1 for w in tokens if w in t)
        if hits >= max(2, len(tokens) // 2) and t:
            return {"status": "verified", "evidence": "The public page mentions the same tools or work as the claim.", "facts": [evidence_text[:180]]}
        return {"status": "unclear", "evidence": "No clear public source was found for this claim. Ask in the interview.", "facts": []}

    data, source = complete_json(instruction, fallback=fb)
    if not isinstance(data, dict):
        data = fb()
        source = "demo"
    data.setdefault("status", "unclear")
    data.setdefault("evidence", "Not enough public evidence.")
    data.setdefault("facts", [])
    return data, source


def match_resume(resume_text: str, job_text: str, offline_result: dict[str, Any]) -> tuple[dict[str, Any], Source]:
    instruction = f"""You are Rise, a career coach for students. Compare this resume with the job post.
Only use skills that actually appear in the job post. Do not invent work experience.
For each skill return status: matched (clearly on the resume), unclear (weak or only a related skill), or missing.
Return JSON: {{"match": 0-100, "results": [{{"skill_id": "short-id", "name": "...", "importance": "must"|"nice", "status": "matched"|"unclear"|"missing", "reason": "plain sentence", "evidence": "resume line or null"}}]}}
Job post:
{job_text[:8000]}

Resume:
{resume_text[:8000]}
"""
    data, source = complete_json(instruction, fallback=lambda: offline_result)
    if not isinstance(data, dict) or "results" not in data:
        return offline_result, "demo"
    return data, source


def rewrite_resume(resume_text: str, confirmed: list[dict[str, str]], offline_text: str) -> tuple[dict[str, Any], Source]:
    instruction = f"""You are Rise. Improve this resume by adding ONLY the skills the student confirmed.
Do not invent employers, dates, titles or tools. You may polish the student's own one-line proof.
Return JSON: {{"after_text": "full resume text", "added": ["skill names"]}}
Confirmed skills (with optional proof lines from the student):
{json.dumps(confirmed)}

Original resume:
{resume_text[:8000]}
"""
    data, source = complete_json(
        instruction,
        fallback=lambda: {"after_text": offline_text, "added": [c.get("skill_id") or c.get("name") or "" for c in confirmed]},
    )
    if not isinstance(data, dict) or "after_text" not in data:
        return {"after_text": offline_text, "added": []}, "demo"
    return data, source
