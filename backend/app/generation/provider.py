import json
import httpx
from app.core.config import settings


class ProviderUnavailable(RuntimeError):
    pass


def complete(system: str, user: str) -> dict:
    if not settings.llm_base_url or not settings.llm_model or not settings.llm_api_key:
        raise ProviderUnavailable("Configure LLM_BASE_URL, LLM_MODEL and LLM_API_KEY in backend/.env.")
    try:
        response = httpx.post(
            settings.llm_base_url.rstrip("/") + "/chat/completions",
            headers={"Authorization": f"Bearer {settings.llm_api_key}"},
            json={"model": settings.llm_model, "temperature": 0,
                  "response_format": {"type": "json_object"},
                  "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]},
            timeout=90)
        response.raise_for_status()
        data = json.loads(response.json()["choices"][0]["message"]["content"])
        if not isinstance(data, dict):
            raise ValueError("Expected JSON object")
        return data
    except (httpx.HTTPError, ValueError, KeyError, IndexError) as exc:
        raise ProviderUnavailable("The configured language model could not return a valid response.") from exc
