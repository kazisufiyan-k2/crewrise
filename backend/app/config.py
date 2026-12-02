from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    gemini_api_key: str = ""
    groq_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash"
    groq_model: str = "openai/gpt-oss-120b"

    # Local OpenAI-compatible server, e.g. http://127.0.0.1:11434
    # Empty URL means Ollama is skipped, even if a model name is set.
    ollama_base_url: str = ""
    ollama_model: str = "llama3.2"
    # Comma-separated. Only listed providers are tried, then the offline fallback.
    # Use "ollama" so candidate data never leaves this machine.
    # Default keeps the free cloud path first: gemini,groq,ollama
    llm_provider_order: str = "gemini,groq,ollama"

    crustdata_api_key: str = ""
    olostep_api_key: str = ""

    supabase_url: str = ""
    supabase_service_key: str = ""

    frontend_origin: str = "http://localhost:3000"

    # Public site URL used in candidate emails (submit links). No trailing path.
    app_base_url: str = "http://localhost:3000"
    # Resend free tier. Empty key keeps the flow on an in-app email preview.
    resend_api_key: str = ""
    resend_from: str = "RiseCrew <onboarding@resend.dev>"

    sqlite_path: str = "./data/risecrew.db"
    checkpoint_path: str = "./data/checkpoints.db"

    host: str = "0.0.0.0"
    port: int = Field(default=8000, alias="PORT")

    @property
    def cors_origins(self) -> list[str]:
        origins = [o.strip() for o in self.frontend_origin.split(",") if o.strip()]
        return origins or ["http://localhost:3000"]

    @property
    def supabase_configured(self) -> bool:
        return bool(self.supabase_url and self.supabase_service_key)

    @property
    def sqlite_file(self) -> Path:
        path = Path(self.sqlite_path)
        if not path.is_absolute():
            path = BACKEND_DIR / path
        return path

    @property
    def checkpoint_file(self) -> Path:
        path = Path(self.checkpoint_path)
        if not path.is_absolute():
            path = BACKEND_DIR / path
        return path


@lru_cache
def get_settings() -> Settings:
    return Settings()
