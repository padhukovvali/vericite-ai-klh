import re


def tokenize(text: str) -> list[str]:
    return re.findall(r"[a-z]+|\d+(?:\.\d+)?%?", text.lower())


class KeywordSearch:
    def __init__(self, chunks):
        from rank_bm25 import BM25Okapi
        self.ids = [c.chunk_id for c in chunks]
        self.index = BM25Okapi([tokenize(c.text) or [""] for c in chunks])

    def search(self, question: str, limit: int) -> list[str]:
        scores = self.index.get_scores(tokenize(question))
        return [self.ids[i] for i in sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)
                if scores[i] > 0][:limit]
