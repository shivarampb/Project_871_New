from __future__ import annotations
import json
from pathlib import Path
from pydantic import BaseModel
from pydantic_settings import BaseSettings, SettingsConfigDict

CONFIG_PATH = Path(__file__).parent.parent.parent / "Current" / "config" / "settings.json"
ENV_PATH    = Path(__file__).parent.parent / ".env"   # New/backend/.env
OUTPUT_DIR  = Path(__file__).parent.parent.parent / "New" / "output"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

class ProviderCfg(BaseModel):
    api_key: str = ""
    model: str = ""
    url: str = ""

class AppSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=str(ENV_PATH), env_file_encoding="utf-8", extra="ignore")

    llm_provider: str = "glm"
    google_api_key: str = ""
    anthropic_api_key: str = ""
    openai_api_key: str = ""
    glm_api_key: str = ""
    flask_port: int = 8000
    fallback_chain: list[str] = ["anthropic", "openai", "gemini", "glm", "ollama"]

    def load_full_config(self) -> dict:
        """Load merged config: .env values are the base; settings.json saved values override them."""
        cfg: dict = {
            "provider": self.llm_provider,
            "fallback_chain": self.fallback_chain,
            "anthropic": {"api_key": self.anthropic_api_key, "model": "claude-sonnet-4-5"},
            "openai":    {"api_key": self.openai_api_key,    "model": "gpt-4o"},
            "gemini":    {"api_key": self.google_api_key,    "model": "gemini-2.5-flash"},
            "glm":       {"api_key": self.glm_api_key,       "model": "glm-4-plus"},
            "ollama":    {"url": "http://localhost:11434",    "model": "llama3"},
            "lmstudio":  {"url": "http://localhost:1234",     "model": "local-model"},
        }
        if CONFIG_PATH.exists():
            try:
                saved = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
                for key, val in saved.items():
                    if isinstance(val, dict):
                        for k, v in val.items():
                            if v:  # only override with non-empty saved values
                                cfg.setdefault(key, {})[k] = v
                    elif val:
                        cfg[key] = val
            except Exception:
                pass
        return cfg

    def save_config(self, data: dict) -> None:
        CONFIG_PATH.parent.mkdir(parents=True, exist_ok=True)
        CONFIG_PATH.write_text(json.dumps(data, indent=2), encoding="utf-8")

settings = AppSettings()
