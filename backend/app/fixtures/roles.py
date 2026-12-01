"""Role-family registry. Templates live in role_templates.json so new fields are easy to add."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any

DATA_PATH = Path(__file__).with_name("role_templates.json")

CITIES = {
    "surat": "Surat, Gujarat",
    "mumbai": "Mumbai, Maharashtra",
    "delhi": "Delhi, India",
    "new delhi": "Delhi, India",
    "noida": "Noida, Uttar Pradesh",
    "gurgaon": "Gurugram, Haryana",
    "gurugram": "Gurugram, Haryana",
    "bengaluru": "Bengaluru, Karnataka",
    "bangalore": "Bengaluru, Karnataka",
    "hyderabad": "Hyderabad, Telangana",
    "chennai": "Chennai, Tamil Nadu",
    "pune": "Pune, Maharashtra",
    "ahmedabad": "Ahmedabad, Gujarat",
    "kolkata": "Kolkata, West Bengal",
    "jaipur": "Jaipur, Rajasthan",
    "navsari": "Navsari, Gujarat",
    "vadodara": "Vadodara, Gujarat",
    "bardoli": "Bardoli, Gujarat",
    "indore": "Indore, Madhya Pradesh",
    "kochi": "Kochi, Kerala",
    "chandigarh": "Chandigarh, India",
}

SENIORITY_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("intern", re.compile(r"\b(intern|internship|trainee)\b", re.I)),
    ("junior", re.compile(r"\b(junior|fresher|entry[- ]level|associate|jr\.?)\b", re.I)),
    ("lead", re.compile(r"\b(lead|staff|principal|head of|director|vp)\b", re.I)),
    ("senior", re.compile(r"\b(senior|sr\.?|experienced)\b", re.I)),
    ("mid", re.compile(r"\b(mid[- ]level|midlevel)\b", re.I)),
]


@dataclass(frozen=True)
class RoleTemplate:
    id: str
    default_title: str
    aliases: tuple[str, ...]
    must_have: tuple[str, ...]
    nice_to_have: tuple[str, ...]
    evidence_sources: tuple[str, ...]
    evidence_domains: tuple[str, ...]
    crustdata_query: str
    job_type: str
    salary: str
    default_work_notes: str
    questions: list[dict[str, str]]
    work_test: dict[str, Any]

    def titled(self, seniority: str | None = None, override: str | None = None) -> str:
        base = override or self.default_title
        if seniority == "intern" and "intern" not in base.lower():
            return f"{base} Intern"
        if seniority == "junior" and not re.search(r"junior|associate|intern", base, re.I):
            return f"Junior {base}"
        if seniority == "senior" and "senior" not in base.lower():
            return f"Senior {base}"
        if seniority == "lead" and not re.search(r"lead|head|director|staff|principal", base, re.I):
            return f"Lead {base}"
        return base

    def search_query(self, title: str, location: str) -> str:
        q = self.crustdata_query.replace("{title}", title).replace("{location}", location or "").strip()
        return re.sub(r"\s+", " ", q)

    def evidence_query(self, name: str, claim: str) -> str:
        domains = " OR ".join(f"site:{d}" for d in self.evidence_domains[:4])
        if domains:
            return f"{name} {claim} ({domains})"
        return f"{name} {claim}"


def _as_template(raw: dict[str, Any]) -> RoleTemplate:
    return RoleTemplate(
        id=raw["id"],
        default_title=raw.get("default_title") or "Team member",
        aliases=tuple(a.lower() for a in (raw.get("aliases") or [])),
        must_have=tuple(raw.get("must_have") or []),
        nice_to_have=tuple(raw.get("nice_to_have") or []),
        evidence_sources=tuple(raw.get("evidence_sources") or []),
        evidence_domains=tuple(raw.get("evidence_domains") or []),
        crustdata_query=raw.get("crustdata_query") or "{title} {location}",
        job_type=raw.get("job_type") or "Full time",
        salary=raw.get("salary") or "Not set",
        default_work_notes=raw.get("default_work_notes") or "Give a short practical task for this role. 2 hours max.",
        questions=list(raw.get("questions") or []),
        work_test=dict(raw.get("work_test") or {}),
    )


@lru_cache
def _data() -> dict[str, Any]:
    return json.loads(DATA_PATH.read_text(encoding="utf-8"))


def generic_template() -> RoleTemplate:
    raw = {"id": "generic", **_data()["generic"]}
    return _as_template(raw)


def all_templates() -> list[RoleTemplate]:
    return [_as_template(item) for item in _data()["families"]] + [generic_template()]


def template_by_id(role_id: str) -> RoleTemplate:
    if role_id == "generic":
        return generic_template()
    for t in all_templates():
        if t.id == role_id:
            return t
    return generic_template()


def detect_seniority(text: str) -> str | None:
    for label, pat in SENIORITY_PATTERNS:
        if pat.search(text or ""):
            return label
    m = re.search(r"\b(\d+)\+?\s*(?:years?|yrs?)\b", text or "", re.I)
    if m:
        years = int(m.group(1))
        if years >= 8:
            return "senior"
        if years >= 3:
            return "mid"
        return "junior"
    return None


def detect_location(text: str) -> str:
    raw = text or ""
    lower = raw.lower()
    remote = bool(re.search(r"\bremote\b", lower))
    city = None
    # Longer names first
    for key in sorted(CITIES, key=len, reverse=True):
        if re.search(rf"\b{re.escape(key)}\b", lower):
            city = CITIES[key]
            break
    if not city:
        m = re.search(r"\b(?:in|at|near|from)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)", raw)
        if m and m.group(1).lower() not in {"in", "at", "near", "from", "india"}:
            guess = m.group(1).strip()
            city = CITIES.get(guess.lower(), f"{guess.title()}, India")
    if remote and city:
        return f"{city.split(',')[0]} / Remote"
    if remote:
        return "Remote, India"
    return city or "India"


def detect_role(text: str) -> RoleTemplate:
    """Pick the best family by alias hit length, then fall back to generic."""
    lower = (text or "").lower()
    best: tuple[int, RoleTemplate] | None = None
    for tmpl in all_templates():
        if tmpl.id == "generic":
            continue
        for alias in tmpl.aliases:
            if alias and alias in lower:
                score = len(alias)
                if best is None or score > best[0]:
                    best = (score, tmpl)
    return best[1] if best else generic_template()


def detect_title(text: str, tmpl: RoleTemplate, seniority: str | None) -> str:
    """Prefer a title the owner actually typed when it is close to the family."""
    raw = text or ""
    # "AI engineer", "frontend developer", etc.
    for alias in sorted(tmpl.aliases, key=len, reverse=True):
        if alias and alias in raw.lower():
            # Use the default title (cleaner) unless the alias already looks like a title
            break
    override = None
    m = re.search(
        r"(?:hire|need|looking for|want|recruit)\s+(?:an?\s+)?([A-Za-z][A-Za-z0-9 /+&.-]{2,40})",
        raw,
        re.I,
    )
    if m:
        guess = re.sub(r"\s+(?:in|at|who|with|for|to)\b.*", "", m.group(1), flags=re.I).strip(" .")
        if 2 < len(guess) < 42 and guess.lower() not in {"someone", "people", "person"}:
            override = guess.title()
    return tmpl.titled(seniority, override if tmpl.id != "generic" else override)


def parse_salary(text: str, fallback: str = "") -> str:
    raw = text or ""
    money = re.search(r"₹\s*[\d,]+(?:\s*[lL])?(?:\s*(?:to|-|–)\s*₹?\s*[\d,]+(?:\s*[lL])?)?(?:\s*(?:/?\s*year|/?\s*annum|a year|lpa))?", raw)
    if not money:
        money = re.search(r"₹\s*[\d,]+k?(?:\s*(?:to|-|–)\s*₹?\s*[\d,]+k?)?(?:\s*(?:a|/)?\s*month)?", raw, re.I)
    if not money:
        money = re.search(r"\b(\d{2,3})\s*k\b", raw, re.I)
    if not money:
        money = re.search(r"\b(\d{1,2})\s*lpa\b", raw, re.I)
    if not money:
        return fallback
    salary = money.group(0)
    if re.search(r"lpa|year|annum|\bl\b", salary, re.I) and "year" not in salary.lower() and "lpa" not in salary.lower():
        salary = salary + " / year"
    elif "month" not in salary.lower() and "year" not in salary.lower() and "lpa" not in salary.lower():
        if re.search(r"\bk\b", salary, re.I) or "₹" in salary:
            salary = salary + " / month"
    return salary
