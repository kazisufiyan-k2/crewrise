"""Read a public GitHub repository with the unauthenticated API. No token, no paid calls."""

from __future__ import annotations

import base64
import logging
import re
from typing import Any

import httpx

log = logging.getLogger("risecrew.github")

_KEY_NAMES = {
    "readme.md",
    "package.json",
    "requirements.txt",
    "pyproject.toml",
    "main.py",
    "app.py",
    "index.ts",
    "index.tsx",
    "page.tsx",
    "server.py",
}
_SKIP_DIRS = {"node_modules", ".git", "dist", "build", "venv", ".venv", "__pycache__"}


def parse_repo(url: str) -> tuple[str, str] | None:
    match = re.search(r"github\.com/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+)", url or "")
    if not match:
        return None
    owner, repo = match.group(1), match.group(2)
    if repo.endswith(".git"):
        repo = repo[:-4]
    return owner, repo


def fetch_repo(url: str) -> dict[str, Any]:
    """Return readme, a path tree, and a few small source files. Errors stay inside the dict."""
    parsed = parse_repo(url)
    if not parsed:
        return {"readme": "", "tree": [], "files": [], "error": "That link is not a public GitHub repository URL."}
    owner, repo = parsed
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "RiseCrew-hackathon",
    }
    try:
        with httpx.Client(timeout=12.0, headers=headers) as client:
            readme = _readme(client, owner, repo)
            tree = _tree(client, owner, repo)
            files = _key_files(client, owner, repo, tree)
    except Exception as exc:  # noqa: BLE001
        log.info("GitHub read failed for %s/%s: %s", owner, repo, exc)
        return {
            "readme": "",
            "tree": [],
            "files": [],
            "error": "The GitHub repository could not be read. Check that it is public.",
        }
    return {"readme": readme, "tree": tree, "files": files, "error": ""}


def _readme(client: httpx.Client, owner: str, repo: str) -> str:
    res = client.get(f"https://api.github.com/repos/{owner}/{repo}/readme")
    if res.status_code == 404:
        return ""
    res.raise_for_status()
    body = res.json()
    content = body.get("content") or ""
    if body.get("encoding") == "base64" and content:
        try:
            return base64.b64decode(content).decode("utf-8", errors="replace")[:8000]
        except Exception:  # noqa: BLE001
            return ""
    return str(content)[:8000]


def _tree(client: httpx.Client, owner: str, repo: str) -> list[str]:
    res = client.get(f"https://api.github.com/repos/{owner}/{repo}/git/trees/HEAD", params={"recursive": "1"})
    if res.status_code >= 400:
        return []
    paths: list[str] = []
    for item in res.json().get("tree") or []:
        if item.get("type") != "blob":
            continue
        path = str(item.get("path") or "")
        if not path or any(part in _SKIP_DIRS for part in path.split("/")):
            continue
        paths.append(path)
        if len(paths) >= 200:
            break
    return paths


def _key_files(client: httpx.Client, owner: str, repo: str, tree: list[str]) -> list[dict[str, str]]:
    ranked = sorted(tree, key=lambda p: (0 if p.split("/")[-1].lower() in _KEY_NAMES else 1, p.count("/"), len(p)))
    chosen = [p for p in ranked if not p.lower().endswith("readme.md")][:5]
    files: list[dict[str, str]] = []
    for path in chosen:
        res = client.get(f"https://api.github.com/repos/{owner}/{repo}/contents/{path}")
        if res.status_code >= 400:
            continue
        body = res.json()
        if isinstance(body, list) or body.get("encoding") != "base64":
            continue
        size = int(body.get("size") or 0)
        if size > 80_000:
            continue
        try:
            text = base64.b64decode(body.get("content") or "").decode("utf-8", errors="replace")
        except Exception:  # noqa: BLE001
            continue
        if "\x00" in text:
            continue
        files.append({"path": path, "text": text[:4000]})
    return files
