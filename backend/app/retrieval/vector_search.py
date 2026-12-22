from functools import lru_cache
from pathlib import Path
from app.core.config import settings


@lru_cache(maxsize=2)
def embedding_model(name: str):
    from sentence_transformers import SentenceTransformer
    return SentenceTransformer(name)


def collection(path: Path):
    import chromadb
    return chromadb.PersistentClient(path=str(path / "chroma")).get_or_create_collection(
        name="regulations", embedding_function=None, metadata={"hnsw:space": "cosine"})


def build_vector_index(path, chunks):
    model = embedding_model(settings.embedding_model)
    col = collection(path)
    for start in range(0, len(chunks), 64):
        batch = chunks[start:start + 64]
        vectors = model.encode([c.text for c in batch], normalize_embeddings=True).tolist()
        col.add(ids=[c.chunk_id for c in batch], documents=[c.text for c in batch], embeddings=vectors)


def search(path: Path, question: str, limit: int) -> list[str]:
    col = collection(path)
    count = col.count()
    if not count:
        return []
    vector = embedding_model(settings.embedding_model).encode(question, normalize_embeddings=True).tolist()
    return col.query(query_embeddings=[vector], n_results=min(limit, count))["ids"][0]
