from __future__ import annotations

import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Isolate every test run on a temp SQLite file, no API keys.
@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> TestClient:
    monkeypatch.setenv("SQLITE_PATH", str(tmp_path / "risecrew.db"))
    monkeypatch.setenv("CHECKPOINT_PATH", str(tmp_path / "checkpoints.db"))
    monkeypatch.setenv("GEMINI_API_KEY", "")
    monkeypatch.setenv("GROQ_API_KEY", "")
    monkeypatch.setenv("OLLAMA_BASE_URL", "")
    monkeypatch.setenv("OLLAMA_MODEL", "llama3.2")
    monkeypatch.setenv("LLM_PROVIDER_ORDER", "gemini,groq,ollama")
    monkeypatch.setenv("CRUSTDATA_API_KEY", "")
    monkeypatch.setenv("OLOSTEP_API_KEY", "")
    monkeypatch.setenv("SUPABASE_URL", "")
    monkeypatch.setenv("SUPABASE_SERVICE_KEY", "")
    monkeypatch.setenv("FRONTEND_ORIGIN", "http://localhost:3000")
    monkeypatch.setenv("RESEND_API_KEY", "")
    monkeypatch.setenv("RESEND_FROM", "RiseCrew <onboarding@resend.dev>")
    monkeypatch.setenv("APP_BASE_URL", "http://localhost:3000")
    monkeypatch.setenv("DISABLE_SCHEDULER", "1")

    import app.config as config
    import app.db.store as store
    import app.agents.graph as graph

    config.get_settings.cache_clear()
    store.reset_store(config.get_settings())
    graph.reset_graph()

    from app.main import app

    with TestClient(app) as c:
        yield c

    graph.reset_graph()
    config.get_settings.cache_clear()
