from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND / ".env", extra="ignore")
    pdf_path: Path = BACKEND / "data" / "Problem 1 KLH_Document.pdf"
    storage_path: Path = BACKEND / "storage"
    llm_base_url: str = ""
    llm_model: str = ""
    llm_api_key: str = ""
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    rerank_model: str = "cross-encoder/ms-marco-MiniLM-L6-v2"
    retrieval_candidates: int = 20
    retrieval_top_k: int = 6
    rerank_min_score: float = 0.0
    max_question_length: int = 4000


settings = Settings()
