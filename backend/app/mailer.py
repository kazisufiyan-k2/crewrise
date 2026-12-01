"""Email copy and an optional Resend send. Missing key or a failed send returns a preview."""

from __future__ import annotations

import logging
from typing import Any

import httpx

from app.config import get_settings

log = logging.getLogger("risecrew.mail")


def company_sign(company: dict[str, Any]) -> str:
    name = (company.get("name") or "Demo Co.").strip()
    hr = (company.get("hrName") or company.get("hr_name") or "HR").strip()
    address = (company.get("address") or "").strip()
    lines = [hr, name]
    if address:
        lines.append(address)
    logo = (company.get("logo") or "").strip()
    if logo.startswith("http"):
        lines.append(f"Logo: {logo}")
    return "\n".join(lines)


def send_email(*, to: str, subject: str, body: str) -> bool:
    """Return True only when Resend accepts the message. Never raises for a missing key."""
    settings = get_settings()
    if not settings.resend_api_key or not to or "@" not in to:
        return False
    payload = {
        "from": settings.resend_from or "RiseCrew <onboarding@resend.dev>",
        "to": [to],
        "subject": subject,
        "text": body,
    }
    try:
        res = httpx.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {settings.resend_api_key}", "Content-Type": "application/json"},
            json=payload,
            timeout=12.0,
        )
        if res.status_code >= 400:
            log.info("Resend declined a message (%s)", res.status_code)
            return False
        return True
    except Exception as exc:  # noqa: BLE001
        log.info("Resend was not reachable: %s", exc)
        return False


def preview(*, to: str, subject: str, body: str, kind: str, token: str | None = None, candidate_id: str | None = None) -> dict[str, Any]:
    sent = send_email(to=to, subject=subject, body=body)
    return {
        "to": to or "(no email yet — add a contact on the profile)",
        "subject": subject,
        "body": body,
        "kind": kind,
        "sent": sent,
        "token": token,
        "candidateId": candidate_id,
    }
