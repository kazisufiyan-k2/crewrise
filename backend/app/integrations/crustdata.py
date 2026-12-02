"""Crustdata People Search adapter.

Docs: https://docs.crustdata.com/person-docs/search/introduction
POST https://api.crustdata.com/person/search
Headers: Authorization: Bearer <key>, x-api-version: 2025-11-01
"""

from __future__ import annotations

import logging
import re
from typing import Any

from app.config import get_settings
from app.integrations.http import request_json
from app.fixtures.demo import seed_candidates_for_job
from app.schemas import Candidate, Reason, SourceKind
from app.timeutil import stamp

log = logging.getLogger("risecrew.crustdata")

CRUSTDATA_URL = "https://api.crustdata.com/person/search"
API_VERSION = "2025-11-01"


def _initials(name: str) -> str:
    parts = [p for p in re.split(r"\s+", name.strip()) if p]
    if not parts:
        return "?"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()


def _blankish(value: Any) -> bool:
    if value is None:
        return True
    text = str(value).strip()
    return text in {"", "—", "-", "–", "None", "null"}


def _years(profile: dict[str, Any]) -> str:
    basic = profile.get("basic_profile") or {}
    for key in (
        "years_of_experience",
        "total_experience_years",
        "experience_years",
        "years_experience",
        "total_experience",
        "experience_year",
    ):
        raw = profile.get(key) if profile.get(key) not in (None, "") else basic.get(key)
        if _blankish(raw):
            continue
        if isinstance(raw, (int, float)):
            n = int(raw) if float(raw) == int(raw) else raw
            return f"{n} yr" if n == 1 else f"{n} yrs"
        text = str(raw).strip()
        match = re.search(r"(\d+(?:\.\d+)?)", text)
        if match:
            n = float(match.group(1))
            n_s: int | float = int(n) if n == int(n) else n
            return f"{n_s} yr" if n_s == 1 else f"{n_s} yrs"
        return text
    exp = profile.get("experience") or profile.get("experiences") or basic.get("experience") or basic.get("experiences") or []
    if isinstance(exp, list) and exp:
        n = len(exp)
        return f"{n} role" if n == 1 else f"{n} roles"
    return ""


def _place_name(value: Any) -> str:
    if _blankish(value):
        return ""
    if isinstance(value, dict):
        for key in ("raw", "city", "name", "full_location", "location", "locality", "region"):
            found = _place_name(value.get(key))
            if found:
                return found
        return ""
    text = str(value).strip()
    if _blankish(text):
        return ""
    return text.split(",")[0].strip()


def _city(profile: dict[str, Any]) -> str:
    basic = profile.get("basic_profile") or {}
    loc = basic.get("location") or profile.get("location") or {}
    return (
        _place_name(loc)
        or _place_name(basic.get("full_location"))
        or _place_name(basic.get("city"))
        or _place_name(profile.get("city"))
        or _place_name(profile.get("current_location"))
        or _place_name(basic.get("current_location"))
        or _place_name(basic.get("region"))
        or _place_name(profile.get("region"))
        or ""
    )


def _headline(profile: dict[str, Any]) -> str:
    basic = profile.get("basic_profile") or {}
    return basic.get("headline") or basic.get("current_title") or profile.get("headline") or "Candidate"


def _name(profile: dict[str, Any]) -> str:
    basic = profile.get("basic_profile") or {}
    return basic.get("name") or basic.get("professional_network_name") or profile.get("name") or "Unknown"


def _skills(profile: dict[str, Any]) -> list[str]:
    raw = profile.get("skills") or (profile.get("basic_profile") or {}).get("skills") or []
    names: list[str] = []
    if isinstance(raw, list):
        for item in raw:
            if isinstance(item, str):
                names.append(item)
            elif isinstance(item, dict):
                n = item.get("name") or item.get("skill")
                if n:
                    names.append(str(n))
    return names[:8]


def _slug(name: str, person_id: Any) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "candidate"
    if person_id is not None:
        return f"{base}-{person_id}"
    return base


def _http_url(value: Any) -> str | None:
    if isinstance(value, str):
        raw = value.strip()
        if raw.startswith("http://") or raw.startswith("https://"):
            return raw
        lowered = raw.lower()
        if lowered.startswith("github.com/") or lowered.startswith("www.github.com/"):
            return "https://" + raw.lstrip("/")
        if lowered.startswith("linkedin.com/") or lowered.startswith("www.linkedin.com/"):
            return "https://" + raw.lstrip("/")
        return None
    if isinstance(value, dict):
        return _http_url(value.get("url") or value.get("link") or value.get("value") or value.get("href"))
    return None


def _links(profile: dict[str, Any]) -> dict[str, str | None]:
    """Pull public profile URLs. LinkedIn comes from Crustdata when the payload has it."""
    basic = profile.get("basic_profile") or {}
    social = profile.get("social_handles") or basic.get("social_handles") or {}
    bag: dict[str, str] = {}
    if isinstance(social, dict):
        for key, value in social.items():
            url = _http_url(value)
            if url:
                bag[str(key).lower()] = url
    elif isinstance(social, list):
        for item in social:
            if not isinstance(item, dict):
                continue
            kind = str(item.get("type") or item.get("network") or item.get("platform") or "").lower()
            url = _http_url(item.get("url") or item.get("link") or item)
            if kind and url:
                bag[kind] = url

    def pick(*keys: str) -> str | None:
        for key in keys:
            found = _http_url(profile.get(key)) or _http_url(basic.get(key)) or bag.get(key)
            if found:
                return found
        return None

    def collect_urls(value: Any, out: list[str], depth: int = 0) -> None:
        if depth > 4 or value is None:
            return
        url = _http_url(value)
        if url:
            out.append(url)
            if not isinstance(value, (dict, list)):
                return
        if isinstance(value, dict):
            for item in value.values():
                collect_urls(item, out, depth + 1)
        elif isinstance(value, list):
            for item in value:
                collect_urls(item, out, depth + 1)

    extras: list[str] = []
    for key in ("websites", "website", "urls", "social_urls", "profiles", "links", "open_to_work"):
        collect_urls(profile.get(key), extras)
        collect_urls(basic.get(key), extras)

    github = pick("github", "github_url", "github_profile_url", "github_username")
    linkedin = pick(
        "linkedin",
        "linkedin_url",
        "linkedin_profile_url",
        "flagship_profile_url",
        "linkedin_flagship_url",
    )
    for url in extras:
        low = url.lower()
        if not github and "github.com" in low:
            github = url
        if not linkedin and "linkedin.com" in low:
            linkedin = url

    email = None
    emails = profile.get("emails") or basic.get("emails") or profile.get("email") or basic.get("email")
    if isinstance(emails, str):
        email = emails
    elif isinstance(emails, list) and emails:
        first = emails[0]
        email = first if isinstance(first, str) else (first.get("email") if isinstance(first, dict) else None)

    phone = None
    for key in ("whatsapp", "phone", "mobile", "phone_number", "mobile_number", "phones"):
        raw = profile.get(key) if profile.get(key) not in (None, "") else basic.get(key)
        if raw is None or raw == "":
            continue
        if isinstance(raw, list) and raw:
            raw = raw[0]
        if isinstance(raw, dict):
            raw = raw.get("number") or raw.get("phone") or raw.get("value") or raw.get("raw")
        if raw is None:
            continue
        digits = re.sub(r"\D", "", str(raw))
        if len(digits) >= 10:
            phone = str(raw).strip()
            break

    return {
        "github": github,
        "linkedin": linkedin,
        "email": email if isinstance(email, str) and "@" in email else None,
        "whatsapp": phone,
    }


def profile_to_candidate(profile: dict[str, Any], job_id: str, match: int) -> Candidate:
    name = _name(profile)
    pid = profile.get("crustdata_person_id") or profile.get("id")
    skills = _skills(profile)
    links = _links(profile)
    return Candidate(
        id=_slug(name, pid),
        name=name,
        initials=_initials(name),
        city=_city(profile),
        headline=_headline(profile),
        experience=_years(profile),
        match=match,
        blind_score=max(match - 4, 50),
        stage="sourced",
        source="Crustdata",
        badges=["Sourced live"] if True else [],
        skills=skills,
        why=[Reason(kind="info", text="Sourced from Crustdata people search")],
        claims=[],
        evidence=[],
        timeline=[],
        hue=(hash(name) % 320),
        job_id=job_id,
        data_source="live",
        github=links["github"],
        linkedin=links["linkedin"],
        email=links["email"],
        whatsapp=links.get("whatsapp"),
    )


def _demo(job_id: str, title: str, location: str, limit: int) -> tuple[list[Candidate], SourceKind, str | None]:
    people = seed_candidates_for_job(job_id, title, location)[:limit]
    return people, "demo", None


def search_people(
    *,
    query: str,
    title: str = "",
    location: str = "",
    job_id: str = "search",
    limit: int = 8,
) -> tuple[list[Candidate], SourceKind, str | None]:
    """Search people. Returns (candidates, source, error).

    If the API key is missing or the call fails, returns labelled demo fixtures.
    """
    settings = get_settings()
    if not settings.crustdata_api_key:
        return _demo(job_id, title or query, location, limit)

    filters: dict[str, Any] | None = None
    conditions: list[dict[str, Any]] = []
    # The role goes in the semantic query; a strict headline filter on an LLM title like
    # "Frontend Developer (React/Next.js)" often matches no one, so only location is a hard filter.
    if location:
        # "Bengaluru · Hybrid" -> "Bengaluru"; remote roles search all of India instead of one city
        city = re.split(r"[,·/|]", location)[0].strip()
        if city and city.lower() not in {"remote", "india", "anywhere", "pan india"}:
            conditions.append({"field": "basic_profile.location.full_location", "type": "(.)", "value": city})
        else:
            conditions.append({"field": "basic_profile.location.country", "type": "(.)", "value": "India"})
    if len(conditions) == 1:
        filters = conditions[0]
    elif conditions:
        filters = {"op": "and", "conditions": conditions}

    payload: dict[str, Any] = {
        "search": {"query": query or title or "accountant", "mode": "hybrid"},
        "limit": max(1, min(limit, 25)),
        "fields": [
            "basic_profile.name",
            "basic_profile.headline",
            "basic_profile.location",
            "basic_profile.profile_picture_permalink",
            "social_handles",
        ],
    }
    if filters:
        payload["filters"] = filters

    headers = {
        "Authorization": f"Bearer {settings.crustdata_api_key}",
        "Content-Type": "application/json",
        "x-api-version": API_VERSION,
    }
    try:
        res = request_json("POST", CRUSTDATA_URL, headers=headers, json=payload, timeout=25.0, attempts=2)
        if res.status_code >= 400:
            # Retry a simpler body in case field names or semantic search are rejected
            log.warning("Crustdata rejected the search (%s): %s", res.status_code, res.text[:300])
            simple = {"search": payload["search"], "limit": payload["limit"], "fields": payload["fields"]}
            res = request_json("POST", CRUSTDATA_URL, headers=headers, json=simple, timeout=25.0, attempts=1)
        res.raise_for_status()
        body = res.json()
    except Exception as exc:  # noqa: BLE001
        log.warning("Crustdata search failed, using demo fixtures: %s", exc)
        people, source, _ = _demo(job_id, title or query, location, limit)
        return people, "demo", str(exc)

    profiles = body.get("profiles") or body.get("results") or body.get("data") or []
    if not isinstance(profiles, list) or not profiles:
        people, source, _ = _demo(job_id, title or query, location, limit)
        return people, "demo", "Crustdata returned no profiles"

    out: list[Candidate] = []
    for i, profile in enumerate(profiles[:limit]):
        if not isinstance(profile, dict):
            continue
        match = max(92 - i * 3, 60)
        cand = profile_to_candidate(profile, job_id, match)
        cand.badges = ["Sourced live"]
        out.append(cand)
    if not out:
        return _demo(job_id, title or query, location, limit)
    return out, "live", None
