from app.llm import offline
from app.llm.client import complete_json, llm_status, plan_hire


def test_llm_status_offline(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "")
    monkeypatch.setenv("GROQ_API_KEY", "")
    monkeypatch.setenv("OLLAMA_BASE_URL", "")
    monkeypatch.setenv("LLM_PROVIDER_ORDER", "gemini,groq,ollama")
    from app.config import get_settings

    get_settings.cache_clear()
    status = llm_status()
    assert status["primary"] == "offline"
    get_settings.cache_clear()


def test_plan_hire_accountant_is_deterministic():
    plan, source = plan_hire("Need an accountant in Surat who knows Tally and GST. Budget 25k a month.")
    assert source == "demo"
    assert plan["title"] == "Accountant"
    assert "Surat" in plan["location"]
    assert plan["must_have"]
    assert plan["plan"]


def test_complete_json_never_raises_without_keys():
    data, source = complete_json("hello", fallback={"ok": True})
    assert source == "demo"
    assert data == {"ok": True}


def test_offline_work_test_and_grade():
    task = offline.format_work_test("check tally + gst skills and bank reco", "Accountant")
    assert "GSTR" in task["title"] or "GST" in task["title"]
    grade = offline.grade_submission("")
    assert 0 <= grade["score"] <= 100
    assert grade["checks"]


def test_gemini_retries_on_503_then_succeeds(monkeypatch):
    from app.llm import client

    calls: list[tuple[str, int]] = []

    def once(prompt, schema, model):
        calls.append((model, len(calls)))
        if len(calls) == 1:
            raise RuntimeError("503 UNAVAILABLE. This model is currently experiencing high demand.")
        return '{"ok": true}'

    sleeps: list[float] = []
    monkeypatch.setattr(client, "_gemini_once", once)
    monkeypatch.setattr(client.time, "sleep", lambda s: sleeps.append(s))
    monkeypatch.setattr(client, "get_settings", lambda: type("S", (), {"gemini_model": "gemini-3.5-flash"})())

    text = client._gemini("hello", None)
    assert text == '{"ok": true}'
    assert calls[0][0] == "gemini-3.5-flash"
    assert len(calls) == 2
    assert sleeps == [0.5]


def test_gemini_falls_back_to_stable_free_model(monkeypatch):
    from app.llm import client

    calls: list[str] = []

    def once(prompt, schema, model):
        calls.append(model)
        if model == "gemini-3.5-flash":
            raise RuntimeError("503 UNAVAILABLE. high demand")
        if model == "gemini-2.5-flash":
            return '{"via": "stable"}'
        raise AssertionError(f"unexpected model {model}")

    monkeypatch.setattr(client, "_gemini_once", once)
    monkeypatch.setattr(client.time, "sleep", lambda s: None)
    monkeypatch.setattr(client, "get_settings", lambda: type("S", (), {"gemini_model": "gemini-3.5-flash"})())

    text = client._gemini("hello", None)
    assert text == '{"via": "stable"}'
    assert calls[0] == "gemini-3.5-flash"
    assert "gemini-2.5-flash" in calls
    assert "gemini-2.0-flash" not in calls or calls[-1] == "gemini-2.5-flash"


def test_retryable_error_detection():
    from app.llm.client import _is_retryable_llm_error

    assert _is_retryable_llm_error(RuntimeError("503 UNAVAILABLE. high demand"))
    assert _is_retryable_llm_error(RuntimeError("429 RESOURCE_EXHAUSTED rate limit"))
    assert not _is_retryable_llm_error(RuntimeError("401 invalid api key"))


def _settings(**over):
    class S:
        gemini_api_key = ""
        groq_api_key = ""
        gemini_model = "gemini-3.5-flash"
        groq_model = "openai/gpt-oss-120b"
        ollama_base_url = ""
        ollama_model = "llama3.2"
        llm_provider_order = "gemini,groq,ollama"

    for key, value in over.items():
        setattr(S, key, value)
    return S()


def test_resolve_provider_order():
    from app.llm.client import resolve_provider_order

    assert resolve_provider_order("") == ["gemini", "groq", "ollama"]
    assert resolve_provider_order("ollama") == ["ollama"]
    assert resolve_provider_order("ollama,gemini") == ["ollama", "gemini"]
    assert resolve_provider_order("Ollama, unknown, groq, ollama") == ["ollama", "groq"]


def test_llm_status_ollama_first(monkeypatch):
    from app.llm import client

    monkeypatch.setattr(
        client,
        "get_settings",
        lambda: _settings(
            gemini_api_key="g",
            groq_api_key="q",
            ollama_base_url="http://127.0.0.1:11434",
            llm_provider_order="ollama",
        ),
    )
    status = client.llm_status()
    assert status["primary"] == "ollama"
    assert status["local_only"] is True
    assert status["chain"] == ["ollama"]
    assert status["ollama_model"] == "llama3.2"
    # Cloud keys may exist, but private mode must not list them in the chain.
    assert status["gemini"] is True
    assert "gemini" not in status["chain"]


def test_complete_json_uses_ollama_and_skips_cloud_in_private_mode(monkeypatch):
    from app.llm import client

    calls: list[str] = []

    def boom(name):
        def inner(*_a, **_k):
            calls.append(name)
            raise AssertionError(f"{name} should not be called in private mode")

        return inner

    monkeypatch.setattr(
        client,
        "get_settings",
        lambda: _settings(
            gemini_api_key="g",
            groq_api_key="q",
            ollama_base_url="http://127.0.0.1:11434",
            ollama_model="llama3.2",
            llm_provider_order="ollama",
        ),
    )
    monkeypatch.setattr(client, "_gemini", boom("gemini"))
    monkeypatch.setattr(client, "_groq", boom("groq"))

    def fake_ollama(prompt, schema):
        calls.append("ollama")
        assert "hello" in prompt
        assert schema == {"type": "object"}
        return '{"ok": true, "via": "ollama"}'

    monkeypatch.setattr(client, "_ollama", fake_ollama)
    data, source = client.complete_json("hello", schema={"type": "object"}, fallback={"ok": False})
    assert source == "live"
    assert data == {"ok": True, "via": "ollama"}
    assert calls == ["ollama"]


def test_complete_json_falls_through_ollama_to_offline(monkeypatch):
    from app.llm import client

    monkeypatch.setattr(
        client,
        "get_settings",
        lambda: _settings(ollama_base_url="http://127.0.0.1:11434", llm_provider_order="ollama"),
    )
    monkeypatch.setattr(client, "_ollama", lambda *_a, **_k: (_ for _ in ()).throw(RuntimeError("connection refused")))
    data, source = client.complete_json("hello", fallback={"ok": True, "via": "offline"})
    assert source == "demo"
    assert data["via"] == "offline"


def test_complete_json_skips_ollama_when_url_empty(monkeypatch):
    from app.llm import client

    calls: list[str] = []
    monkeypatch.setattr(
        client,
        "get_settings",
        lambda: _settings(ollama_model="llama3.2", llm_provider_order="ollama,gemini"),
    )
    monkeypatch.setattr(client, "_ollama", lambda *_a, **_k: calls.append("ollama") or '{"ok": true}')
    data, source = client.complete_json("hello", fallback={"ok": True, "via": "offline"})
    assert source == "demo"
    assert data["via"] == "offline"
    assert calls == []


def test_complete_json_gemini_first_does_not_call_ollama(monkeypatch):
    from app.llm import client

    calls: list[str] = []
    monkeypatch.setattr(
        client,
        "get_settings",
        lambda: _settings(
            gemini_api_key="g",
            ollama_base_url="http://127.0.0.1:11434",
            llm_provider_order="gemini,groq,ollama",
        ),
    )
    monkeypatch.setattr(client, "_gemini", lambda *_a, **_k: '{"ok": true, "via": "gemini"}')
    monkeypatch.setattr(client, "_ollama", lambda *_a, **_k: calls.append("ollama") or '{"ok": false}')
    data, source = client.complete_json("hello", fallback={"ok": False})
    assert source == "live"
    assert data["via"] == "gemini"
    assert calls == []


def test_ollama_posts_chat_payload(monkeypatch):
    from app.llm import client

    captured: dict = {}

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {"message": {"content": '{"score": 88}'}}

    class FakeClient:
        def __init__(self, timeout=None):
            captured["timeout"] = timeout

        def __enter__(self):
            return self

        def __exit__(self, *exc):
            return False

        def post(self, url, json):
            captured["url"] = url
            captured["json"] = json
            return FakeResponse()

    monkeypatch.setattr(
        client,
        "get_settings",
        lambda: _settings(ollama_base_url="http://127.0.0.1:11434/", ollama_model="llama3.2"),
    )

    import httpx

    monkeypatch.setattr(httpx, "Client", FakeClient)
    # _ollama imports httpx inside the function, so patch the module it will bind.
    import sys
    import types

    fake = types.ModuleType("httpx")
    fake.Client = FakeClient
    monkeypatch.setitem(sys.modules, "httpx", fake)

    text = client._ollama("grade this", {"type": "object", "properties": {"score": {"type": "number"}}})
    assert text == '{"score": 88}'
    assert captured["url"] == "http://127.0.0.1:11434/api/chat"
    assert captured["json"]["model"] == "llama3.2"
    assert captured["json"]["stream"] is False
    assert captured["json"]["format"] == "json"
    assert "grade this" in captured["json"]["messages"][1]["content"]
    assert "JSON schema" in captured["json"]["messages"][1]["content"]
