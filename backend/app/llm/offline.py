"""Deterministic offline planner so the app never crashes without API keys."""

from __future__ import annotations

import re
from typing import Any

from app.fixtures.roles import (
    RoleTemplate,
    detect_location,
    detect_role,
    detect_seniority,
    detect_title,
    parse_salary,
    template_by_id,
)
from app.fixtures.skills import SKILLS, mentions


def _has(text: str, *words: str) -> bool:
    t = (text or "").lower()
    return any(w.lower() in t for w in words)


def resolve_role(prompt: str = "", title: str = "") -> RoleTemplate:
    return detect_role(" ".join(p for p in (title, prompt) if p))


def plan_hire(prompt: str) -> dict[str, Any]:
    text = (prompt or "").strip() or "Need a team member"
    tmpl = detect_role(text)
    seniority = detect_seniority(text)
    title = detect_title(text, tmpl, seniority)
    location = detect_location(text)
    salary = parse_salary(text, tmpl.salary)

    must = list(tmpl.must_have)
    nice = list(tmpl.nice_to_have)
    for skill in SKILLS:
        if mentions(text, skill) and skill.name not in must:
            # Owner-named skills go to the front of the must-have list
            must.insert(0, skill.name)
    # Dedup, keep order
    def _dedupe(items: list[str]) -> list[str]:
        seen: set[str] = set()
        out: list[str] = []
        for item in items:
            key = item.lower()
            if key in seen:
                continue
            seen.add(key)
            out.append(item)
        return out

    must, nice = _dedupe(must)[:6], [s for s in _dedupe(nice) if s.lower() not in {m.lower() for m in must}][:5]
    city = location.split(",")[0].split("/")[0].strip()
    where = f"in {city}" if city and city.lower() != "india" else ("remotely" if "remote" in location.lower() else "in India")
    plan = [
        {"agent": "scout", "label": "Turn the request into a skills checklist"},
        {"agent": "scout", "label": "Find candidates from resumes and Crustdata"},
        {"agent": "scout", "label": "Write screening questions"},
        {"agent": "proof", "label": f"Verify claims against public work ({', '.join(tmpl.evidence_sources[:3]) or 'public sources'})"},
        {"agent": "captain", "label": "Ask you to approve the shortlist"},
    ]
    return {
        "title": title,
        "location": location,
        "salary": salary,
        "type": tmpl.job_type,
        "role_family": tmpl.id,
        "seniority": seniority or "mid",
        "evidence_sources": list(tmpl.evidence_sources),
        "plan": plan,
        "summary": (
            f"Plan for hiring a {title} {where}. "
            "I will stop and ask you before anything is sent to candidates."
        ),
        "must_have": must,
        "good_to_have": nice,
    }


def skills_checklist(prompt: str, plan: dict[str, Any] | None = None) -> list[dict[str, str]]:
    plan = plan or plan_hire(prompt)
    title = plan.get("title") or "this"
    items: list[dict[str, str]] = []
    for name in plan.get("must_have") or []:
        items.append({"skill": name, "level": "Must have", "why": f"Core for a {title} role, or you asked for it."})
    for name in plan.get("good_to_have") or []:
        items.append({"skill": name, "level": "Good to have", "why": "Useful, but not required to start."})
    if not items:
        items = [
            {"skill": "Relevant experience", "level": "Must have", "why": "Needed for this role"},
            {"skill": "Clear communication", "level": "Good to have", "why": "Helps day-to-day work"},
        ]
    return items


def screening_questions(title: str, skills: list[dict[str, str]] | None = None, prompt: str = "") -> list[dict[str, str]]:
    tmpl = resolve_role(prompt, title)
    if tmpl.questions:
        return list(tmpl.questions)
    skill_names = ", ".join(s.get("skill", "") for s in (skills or [])[:4]) or title
    return [
        {"type": "Experience", "q": f"Tell me about a time you used {skill_names}.", "checks": "A concrete example, not a slogan"},
        {"type": "Practical", "q": f"If you joined as {title} tomorrow, what would you do in the first week?", "checks": "Sense of priorities"},
        {"type": "Situation", "q": "The owner wants a same-day update and the information is messy. What do you do first?", "checks": "Calm, practical thinking"},
        {"type": "Practical", "q": "Walk me through one mistake you caught in this kind of work.", "checks": "Honesty and attention to detail"},
    ]


def format_work_test(raw: str, title: str = "") -> dict[str, Any]:
    text = (raw or "").strip()
    tmpl = resolve_role(text, title)
    task = dict(tmpl.work_test or {})
    if not task:
        task = {
            "title": f"Practical task for {title or tmpl.default_title}",
            "goal": "Show that you can do the core work of this role with a small, realistic sample.",
            "steps": [
                "Read the sample brief carefully and list what you will do first.",
                "Complete the main task described in the owner's notes.",
                "Double-check your work and note anything unusual.",
                "Write a short summary the owner can read in two minutes.",
            ],
            "deliverable": "One file or short write-up that a busy owner can review.",
            "time": "2 hours",
            "rubric": [
                {"item": "Task completed correctly", "weight": 40},
                {"item": "Clear working", "weight": 30},
                {"item": "Notes for the owner", "weight": 20},
                {"item": "Time discipline", "weight": 10},
            ],
        }
    return task


def grade_submission(note: str | None, title: str = "") -> dict[str, Any]:
    tmpl = resolve_role(note or "", title)
    text = (note or "").lower()

    if tmpl.id == "accounts" and not text:
        return {
            "score": 86,
            "checks": [
                {"ok": True, "text": "GSTR-1 totals match the sample data"},
                {"ok": True, "text": "Found the duplicate purchase bill"},
                {"ok": True, "text": "Bank reco explains the full difference"},
                {"ok": "warn", "text": "GSTR-3B missed one reverse charge line (₹1,260)"},
                {"ok": True, "text": "Notes are short and clear for the owner"},
            ],
            "reasons": [
                {"kind": "plus", "text": "28 of 30 on GSTR-1, all B2B entries correct"},
                {"kind": "minus", "text": "22 of 30 on GSTR-3B because of the reverse charge miss"},
                {"kind": "plus", "text": "25 of 25 on bank reco"},
                {"kind": "plus", "text": "11 of 15 on notes, useful but could be more specific"},
            ],
        }

    rubric = (tmpl.work_test or {}).get("rubric") or []
    signals = {
        "repo": _has(text, "github", "repo", "readme", "commit"),
        "test": _has(text, "test", "eval", "metric", "accuracy", "rubric"),
        "issue": _has(text, "fail", "bug", "duplicate", "limit", "risk", "warning", "miss"),
        "note": len(text) > 40,
        "gst": _has(text, "gstin", "gstr", "b2c", "tally"),
        "bank": _has(text, "bank", "cheque", "reco"),
    }
    if tmpl.id == "accounts":
        checks = [
            {"ok": True if signals["gst"] or "gst" in text else "warn", "text": "Tax or invoice working is present"},
            {"ok": True if signals["issue"] else "warn", "text": "Called out unusual items (duplicates or errors)"},
            {"ok": True if signals["bank"] else "warn", "text": "Explained bank or book differences"},
            {"ok": True if signals["note"] else "warn", "text": "Notes are readable for a busy owner"},
        ]
    elif tmpl.id in {"ai_ml", "software", "frontend"}:
        checks = [
            {"ok": True if signals["repo"] else "warn", "text": "Work is in a repo a teammate can run"},
            {"ok": True if signals["test"] else "warn", "text": "Includes an evaluation or tests"},
            {"ok": True if signals["issue"] else "warn", "text": "Notes failure cases honestly"},
            {"ok": True if signals["note"] else "warn", "text": "Write-up is clear for a busy hiring manager"},
        ]
    else:
        labels = [r.get("item") or "Requirement" for r in rubric] or [
            "Brief followed",
            "Clear working",
            "Honest notes",
            "Easy to review",
        ]
        checks = [
            {"ok": True if (signals["note"] or i == 0) else "warn", "text": label}
            for i, label in enumerate(labels[:4])
        ]
        if signals["issue"] and checks:
            checks[min(1, len(checks) - 1)]["ok"] = True

    if not text and tmpl.id != "accounts":
        # A fair demo grade when no submission notes were provided
        checks = [
            {"ok": True, "text": "Deliverable matches the brief"},
            {"ok": True, "text": "Working is easy to follow"},
            {"ok": "warn", "text": "One part could be more specific"},
            {"ok": True, "text": "Notes are readable for a hiring manager"},
        ]

    score = 70 + 8 * sum(1 for c in checks if c["ok"] is True)
    return {
        "score": min(score, 95),
        "checks": checks,
        "reasons": [
            {"kind": "plus" if c["ok"] is True else "minus", "text": c["text"]}
            for c in checks
        ],
    }


def extract_claims(name: str, headline: str, skills: list[str], experience: str, role_id: str | None = None) -> list[str]:
    claims: list[str] = []
    blob = " ".join([headline, experience, ", ".join(skills)])
    tmpl = template_by_id(role_id) if role_id else detect_role(blob)

    years = re.search(r"(\d+)\s*yr", experience, re.I)
    y = years.group(1) if years else None

    def add(claim: str) -> None:
        if claim and claim not in claims:
            claims.append(claim)

    # Role-aware patterns first, then listed skills
    if tmpl.id == "ai_ml":
        if _has(blob, "pytorch", "tensorflow", "keras"):
            add("Hands-on with PyTorch or TensorFlow")
        if _has(blob, "huggingface", "hugging face", "transformers"):
            add("Publishes or fine-tunes models on Hugging Face")
        if _has(blob, "kaggle"):
            add("Active Kaggle profile")
        if _has(blob, "rag", "langchain", "llm"):
            add("Built RAG or LLM application work")
        if _has(blob, "neurips", "icml", "paper", "arxiv"):
            add("Published or posted research")
    elif tmpl.id in {"software", "frontend"}:
        if _has(blob, "github"):
            add("Public GitHub work")
        if _has(blob, "react", "next"):
            add("Ships React or Next.js interfaces")
        if _has(blob, "api", "backend", "node", "django", "fastapi"):
            add("Built and maintained APIs")
    elif tmpl.id == "design":
        if _has(blob, "figma"):
            add("Product work in Figma")
        if _has(blob, "behance", "dribbble"):
            add("Public Behance or Dribbble portfolio")
        if _has(blob, "design system"):
            add("Has worked on a design system")
    elif tmpl.id == "marketing":
        if _has(blob, "seo"):
            add("SEO campaign experience")
        if _has(blob, "ads", "meta", "google ads"):
            add("Ran paid acquisition campaigns")
        if _has(blob, "analytics", "ga4", "mixpanel"):
            add("Uses analytics to judge campaigns")
    elif tmpl.id == "accounts":
        if _has(blob, "tally"):
            add(f"{y} years with Tally Prime" if y else "Hands-on with Tally Prime")
        if _has(blob, "gst", "gstr"):
            add("Files monthly GST returns (GSTR-1, GSTR-3B)")
        if _has(blob, "excel", "pivot", "vlookup"):
            add("Advanced Excel (pivot tables, VLOOKUP)")
        if _has(blob, "ca inter", "ca intermediate"):
            add("Cleared CA Intermediate")
        if _has(blob, "audit"):
            add("Led GST audits")
        if _has(blob, "payroll"):
            add("Handles payroll")

    for skill in skills[:4]:
        if y:
            add(f"{y} years with {skill}")
        else:
            add(f"Experience with {skill}")
        if len(claims) >= 4:
            break

    if not claims:
        add(headline or f"Experience as described for {name}")
    return claims[:4]


def rewrite_line(proof: str, skill_name: str) -> str:
    t = re.sub(r"\s+", " ", (proof or "").strip())
    if not t:
        return ""
    t = re.sub(r"\b(basically|just|actually|like|very|really)\b\s*", "", t, flags=re.I).strip()
    t = re.sub(r"^(i have|i've|i had|i)\s+", "", t, flags=re.I)
    t = re.sub(r"^(have|had)\s+", "", t, flags=re.I)
    mapping = {
        "use": "Used",
        "used": "Used",
        "make": "Made",
        "made": "Made",
        "prepare": "Prepared",
        "file": "Filed",
        "handle": "Handled",
        "manage": "Managed",
        "work": "Worked",
        "worked": "Worked",
        "create": "Created",
        "build": "Built",
        "built": "Built",
        "help": "Helped",
        "write": "Wrote",
        "check": "Checked",
        "maintain": "Maintained",
        "train": "Trained",
        "trained": "Trained",
        "design": "Designed",
        "designed": "Designed",
        "run": "Ran",
        "ran": "Ran",
    }
    first = t.split(" ")[0].lower() if t else ""
    if first in mapping:
        t = mapping[first] + t[len(first) :]
    elif t:
        t = t[0].upper() + t[1:]
    t = re.sub(r"\bmy\s+", "the ", t, flags=re.I)
    t = re.sub(r"\s+([,.;])", r"\1", t).rstrip(". ")
    if skill_name.lower() not in t.lower():
        t += f" ({skill_name})"
    return t + "."
