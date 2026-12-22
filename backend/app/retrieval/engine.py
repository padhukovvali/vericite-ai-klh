import json
from functools import lru_cache
from app.core.config import settings
from app.core.models import Chunk
from app.ingestion.ingest import fingerprint
from app.retrieval.bm25_search import KeywordSearch
from app.retrieval.fusion import reciprocal_rank_fusion
from app.retrieval.reranker import rerank
from app.retrieval.vector_search import search


@lru_cache(maxsize=2)
def load_generation(generation: str):
    path = settings.storage_path / generation
    chunks = [Chunk.model_validate(c) for c in json.loads((path / "chunks.json").read_text())]
    return path, {c.chunk_id: c for c in chunks}, KeywordSearch(chunks)


def index():
    if not settings.pdf_path.is_file():
        raise FileNotFoundError("The required original PDF is missing.")
    manifest_path = settings.storage_path / "manifest.json"
    if not manifest_path.exists():
        raise RuntimeError("Index missing. Run ingestion first.")
    manifest = json.loads(manifest_path.read_text())
    if manifest["sha256"] != fingerprint(settings.pdf_path) or manifest["embedding_model"] != settings.embedding_model:
        raise RuntimeError("Index is stale. Rebuild it from the current PDF and model.")
    return load_generation(manifest["generation"])


def retrieve(question: str):
    path, chunks, keywords = index()
    limit = settings.retrieval_candidates
    ids = reciprocal_rank_fusion(search(path, question, limit), keywords.search(question, limit))[:limit]
    return rerank(question, [chunks[i] for i in ids if i in chunks])
