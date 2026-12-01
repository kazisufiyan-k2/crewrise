from __future__ import annotations

import re
from typing import Any

from app.fixtures.skills import SKILLS, mentions, related_found
from app.llm import client as llm
from app.llm.offline import rewrite_line

NICE = re.compile(r"(good to have|nice to have|preferred|desirable|bonus|an advantage|is a plus|optional|added advantage)", re.I)
MUST_HEAD = re.compile(r"^(requirements?|responsibilities|key skills|skills required|what you|must have|required|you will)", re.I)
WEAK = re.compile(r"\b(basic|basics|knowledge of|knowledge in|familiar|familiarity|exposure|beginner|learning|currently learning|theory|aware of|awareness|elementary)\b", re.I)
CREDIT = {"matched": 1.0, "unclear": 0.4, "missing": 0.0}


def extract_jd_skills(jd: str) -> list[dict[str, str]]:
    found: dict[str, str] = {}
    mode = "must"
    for raw in jd.replace("\r", "").split("\n"):
        line = raw.strip()
        if not line:
            continue
        is_head = len(line) < 60 and line.endswith((":", "："))
        if is_head or len(line) < 40:
            if NICE.search(line):
                mode = "nice"
            elif MUST_HEAD.search(line):
                mode = "must"
        line_mode = "nice" if NICE.search(line) else mode
        for skill in SKILLS:
            if not mentions(line, skill):
                continue
            prev = found.get(skill.id)
            if not prev or (prev == "nice" and line_mode == "must"):
                found[skill.id] = line_mode
    return [{"skill_id": s.id, "name": s.name, "importance": found[s.id]} for s in SKILLS if s.id in found]


def _fragments(line: str) -> list[str]:
    # Judge comma-separated skill lists one item at a time so "GST basics"
    # does not mark "Tally Prime" on the same line as weak.
    parts = [p.strip() for p in re.split(r"[,;|/]", line) if p.strip()]
    return parts or [line]


def _evaluate(resume_text: str, skill) -> dict[str, str]:
    weak = None
    related = None
    for raw in resume_text.splitlines():
        line = raw.strip()
        if not line:
            continue
        for fragment in _fragments(line):
            if mentions(fragment, skill):
                if WEAK.search(fragment):
                    if not weak:
                        weak = {"status": "unclear", "reason": 'Mentioned with a weak word like "basic" or "knowledge of".', "evidence": fragment}
                else:
                    return {"status": "matched", "reason": "Found clearly on your resume.", "evidence": fragment}
            elif not related:
                rel = related_found(fragment, skill)
                if rel:
                    related = {"status": "unclear", "reason": f"{rel} is on your resume, but {skill.name} is not written clearly.", "evidence": fragment}
    if weak:
        return weak
    if related:
        return related
    return {"status": "missing", "reason": "Not found anywhere on your resume.", "evidence": ""}


def offline_match(resume_text: str, job_text: str) -> dict[str, Any]:
    wanted = extract_jd_skills(job_text)
    results = []
    from app.fixtures.skills import skill_by_id

    for item in wanted:
        skill = skill_by_id(item["skill_id"])
        ev = _evaluate(resume_text, skill)
        results.append({**item, **ev})
    total = sum(1 if r["importance"] == "must" else 0.5 for r in results)
    got = sum((1 if r["importance"] == "must" else 0.5) * CREDIT.get(r["status"], 0) for r in results)
    match = int(round((got / total) * 100)) if total else 0
    return {"match": match, "results": results, "source": "demo"}


def match_resume(resume_text: str, job_text: str) -> dict[str, Any]:
    base = offline_match(resume_text, job_text)
    data, source = llm.match_resume(resume_text, job_text, base)
    results = data.get("results") or base["results"]
    # Keep only well-shaped rows
    clean = []
    for row in results:
        if not isinstance(row, dict):
            continue
        status = row.get("status") or "missing"
        if status not in {"matched", "unclear", "missing"}:
            status = "missing"
        importance = row.get("importance") or "must"
        if importance not in {"must", "nice"}:
            importance = "must"
        clean.append(
            {
                "skill_id": row.get("skill_id") or row.get("skillId") or row.get("id") or row.get("name", "").lower().replace(" ", "-"),
                "name": row.get("name") or row.get("skill") or "",
                "importance": importance,
                "status": status,
                "reason": row.get("reason") or "",
                "evidence": row.get("evidence") or None,
            }
        )
    if not clean:
        clean = base["results"]
        source = "demo"
    match = data.get("match")
    if not isinstance(match, int):
        match = base["match"]
    return {"match": int(match), "results": clean, "source": source}


def _apply_additions(resume_text: str, confirmed: list[dict[str, str]]) -> tuple[str, list[str]]:
    from app.fixtures.skills import skill_by_id

    lines = resume_text.rstrip()
    added: list[str] = []
    skill_bits: list[str] = []
    bullets: list[str] = []
    for item in confirmed:
        sid = item.get("skill_id") or item.get("skillId") or ""
        skill = skill_by_id(sid)
        name = skill.name if skill else sid
        if name:
            skill_bits.append(name)
            added.append(name)
        proof = rewrite_line(item.get("proof") or "", name)
        if proof:
            bullets.append("- " + proof)
    if skill_bits:
        if re.search(r"^skills\b", lines, re.I | re.M):
            lines = re.sub(r"(^skills\b[^\n]*\n(?:.*\n)*?)", r"\1" + ", ".join(skill_bits) + "\n", lines, count=1, flags=re.I)
        else:
            lines = lines + "\n\nSKILLS\n" + ", ".join(skill_bits)
    if bullets:
        if re.search(r"^experience\b", lines, re.I | re.M):
            # append at end of file is safer than slicing a section
            lines = lines + "\n" + "\n".join(bullets)
        else:
            lines = lines + "\n\nEXPERIENCE\n" + "\n".join(bullets)
    return lines.strip(), added


def rewrite_resume(resume_text: str, job_text: str, confirmed: list[dict[str, str]]) -> dict[str, Any]:
    after_text, added = _apply_additions(resume_text, confirmed)
    data, source = llm.rewrite_resume(
        resume_text,
        [{"skill_id": c.get("skill_id") or c.get("skillId"), "proof": c.get("proof") or ""} for c in confirmed],
        after_text,
    )
    text = data.get("after_text") or after_text
    names = data.get("added") or added
    # Re-match the rewritten resume so the new % is consistent
    matched = offline_match(text, job_text)
    return {
        "match": matched["match"],
        "after_text": text,
        "added": names,
        "source": source,
        "results": matched["results"],
    }
