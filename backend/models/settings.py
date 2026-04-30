from pydantic import BaseModel

class ProviderConfig(BaseModel):
    provider: str = "glm"
    fallback_chain: list[str] = ["anthropic", "openai", "gemini", "glm", "ollama"]
    anthropic: dict = {"api_key": "", "model": "claude-sonnet-4-6"}
    openai: dict = {"api_key": "", "model": "gpt-4o"}
    gemini: dict = {"api_key": "", "model": "gemini-2.5-flash"}
    glm: dict = {"api_key": "", "model": "glm-4.6"}
    ollama: dict = {"url": "http://localhost:11434", "model": "llama3"}
    lmstudio: dict = {"url": "http://localhost:1234", "model": "local-model"}
