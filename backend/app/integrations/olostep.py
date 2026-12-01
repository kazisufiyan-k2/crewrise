"""Olostep scrape and search adapters.

Docs:
- Search: POST https://api.olostep.com/v1/searches   (Authorization: Bearer)
- Scrape: POST https://api.olostep.com/v1/scrapes     body: {url_to_scrape, formats}
"""

from __future__ import annotations

import logging
from typing import Any

from app.config import get_settings
from app.integrations.http import request_json
from app.fixtures.demo import DEMO_EVIDENCE_PAGES
from app.schemas import SourceKind

log = logging.getLogger("risecrew.olostep")

SEARCH_URL = "https://api.olostep.com/v1/searches"
SCRAPE_URL = "https://api.olostep.com/v1/scrapes"


def _headers(key: str) -> dict[str, str]:
    return {
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
    }


def _demo_page(query: str) -> dict[str, Any]:
    q = query.lower()
    for key, page in DEMO_EVIDENCE_PAGES.items():
        if key in q:
            return {**page, "source": "demo"}
    return {
        "url": "https://portfolio.example.in/search",
        "title": "Public web search (demo)",
        "snippet": "No live Olostep key is configured, so this is a labelled demo result.",
        "status": "unclear",
        "source": "demo",
        "markdown": "",
    }


def _extract_markdown(body: dict[str, Any]) -> str:
    for key in ("markdown_content", "markdown", "text", "content"):
        val = body.get(key)
        if isinstance(val, str) and val.strip():
            return val
    result = body.get("result") or {}
    if isinstance(result, dict):
        for key in ("markdown_content", "markdown", "text"):
            val = result.get(key)
            if isinstance(val, str) and val.strip():
                return val
    return ""


def scrape_url(url: str) -> tuple[dict[str, Any], SourceKind, str | None]:
    """Scrape one URL. Returns (page, source, error)."""
    settings = get_settings()
    if not settings.olostep_api_key:
        page = _demo_page(url)
        page["url"] = url
        return page, "demo", None
    payload = {"url_to_scrape": url, "formats": ["markdown", "text"]}
    try:
        res = request_json("POST", SCRAPE_URL, headers=_headers(settings.olostep_api_key), json=payload, timeout=40.0)
        res.raise_for_status()
        body = res.json()
    except Exception as exc:  # noqa: BLE001
        log.warning("Olostep scrape failed, using demo: %s", exc)
        page = _demo_page(url)
        page["url"] = url
        return page, "demo", str(exc)
    markdown = _extract_markdown(body if isinstance(body, dict) else {})
    title = ""
    if isinstance(body, dict):
        title = (body.get("metadata") or {}).get("title") if isinstance(body.get("metadata"), dict) else body.get("title") or ""
    return {
        "url": url,
        "title": title or url,
        "snippet": markdown[:400],
        "markdown": markdown,
        "source": "live",
    }, "live", None


def search_web(query: str, limit: int = 5, scrape: bool = True, include_domains: list[str] | None = None) -> tuple[list[dict[str, Any]], SourceKind, str | None]:
    """Search the public web, optionally embedding markdown for each link."""
    settings = get_settings()
    if not settings.olostep_api_key:
        return [_demo_page(query)], "demo", None
    payload: dict[str, Any] = {"query": query, "limit": max(1, min(limit, 25))}
    if include_domains:
        payload["include_domains"] = include_domains
    if scrape:
        payload["scrape_options"] = {"formats": ["markdown"], "timeout": 15}
    try:
        res = request_json("POST", SEARCH_URL, headers=_headers(settings.olostep_api_key), json=payload, timeout=40.0, attempts=1)
        res.raise_for_status()
        body = res.json()
    except Exception as exc:  # noqa: BLE001
        log.warning("Olostep search failed, using demo: %s", exc)
        return [_demo_page(query)], "demo", str(exc)

    links: list[Any] = []
    if isinstance(body, dict):
        result = body.get("result") or body
        links = result.get("links") or result.get("results") or body.get("links") or []
    if not links:
        return [_demo_page(query)], "demo", "Olostep returned no links"

    pages: list[dict[str, Any]] = []
    for link in links[:limit]:
        if not isinstance(link, dict):
            continue
        md = link.get("markdown_content") or link.get("markdown") or ""
        pages.append(
            {
                "url": link.get("url") or "",
                "title": link.get("title") or link.get("url") or "Result",
                "snippet": (link.get("description") or md or "")[:400],
                "markdown": md or "",
                "source": "live",
            }
        )
    if not pages:
        return [_demo_page(query)], "demo", "Olostep returned no usable links"
    return pages, "live", None
