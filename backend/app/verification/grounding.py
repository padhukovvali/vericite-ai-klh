import re
from app.core.models import Citation, Claim


def normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def validate_claims(raw: list[dict], chunks) -> list[Claim]:
    """Accept only verbatim evidence and construct citation metadata locally."""
    by_id = {c.chunk_id: c for c in chunks}
    claims = []
    for item in raw:
        if not isinstance(item, dict):
            continue
        chunk = by_id.get(item.get("chunk_id"))
        quote = item.get("text")
        if not chunk or not isinstance(quote, str):
            continue
        quote = normalize(quote)
        if len(quote) < 12 or quote not in normalize(chunk.text):
            continue
        citation = Citation(section_name=chunk.section_name, pdf_page=chunk.pdf_page,
                            printed_page=chunk.printed_page, chunk_id=chunk.chunk_id)
        claims.append(Claim(text=quote, citations=[citation]))
    return claims
