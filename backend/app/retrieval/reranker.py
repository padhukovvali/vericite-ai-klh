from functools import lru_cache
from app.core.config import settings


@lru_cache(maxsize=2)
def model(name):
    from sentence_transformers import CrossEncoder
    return CrossEncoder(name)


def rerank(question, chunks):
    if not chunks:
        return []
    scores = model(settings.rerank_model).predict([(question, c.text) for c in chunks])
    ranked = sorted(zip(chunks, scores), key=lambda pair: float(pair[1]), reverse=True)
    return [c for c, score in ranked if float(score) >= settings.rerank_min_score][:settings.retrieval_top_k]
