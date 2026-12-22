"""Extract structured document items and build a reproducible local index."""
import argparse
import hashlib
import json
import re
from pathlib import Path

from app.core.config import settings
from app.core.models import Box, Chunk


def fingerprint(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def printed_number(page) -> int | None:
    # Only accept an unambiguous standalone number in the bottom margin.
    import fitz
    rect = page.rect
    words = page.get_text("words", clip=fitz.Rect(0, rect.height * .90, rect.width, rect.height))
    candidates = [int(w[4]) for w in words if re.fullmatch(r"\d{1,4}", w[4])]
    return candidates[0] if len(candidates) == 1 else None


def split_prose(text: str, size: int = 400, overlap: int = 50) -> list[str]:
    words = text.split()
    if not words:
        return []
    result = []
    for start in range(0, len(words), size - overlap):
        result.append(" ".join(words[start:start + size]))
        if start + size >= len(words):
            break
    return result


def extract(path: Path) -> list[Chunk]:
    if not path.is_file():
        raise FileNotFoundError(f"Place the original PDF at {path}")
    import fitz
    from docling.document_converter import DocumentConverter
    from docling_core.types.doc import SectionHeaderItem, TitleItem, TableItem

    with fitz.open(path) as pdf:
        printed = {i + 1: printed_number(p) for i, p in enumerate(pdf)}
        dimensions = {i + 1: (p.rect.width, p.rect.height) for i, p in enumerate(pdf)}
    document = DocumentConverter().convert(str(path)).document
    section = "Document"
    chunks = []
    pending = []
    pending_page = None

    def emit(text, page, kind, boxes):
        ident = hashlib.sha256(f"{path.name}:{page}:{len(chunks)}:{text}".encode()).hexdigest()[:24]
        chunks.append(Chunk(chunk_id=ident, section_name=section, pdf_page=page,
                            printed_page=printed.get(page), chunk_type=kind,
                            source_document=path.name, text=text, boxes=boxes))

    def flush():
        nonlocal pending, pending_page
        if not pending:
            return
        words = []
        ranges = []
        for text, boxes in pending:
            start = len(words)
            words.extend(text.split())
            ranges.append((start, len(words), boxes))
        for start in range(0, len(words), 350):
            end = min(start + 400, len(words))
            boxes = [box for a, b, group in ranges if a < end and b > start for box in group]
            emit(" ".join(words[start:end]), pending_page, "prose", boxes)
            if end == len(words):
                break
        pending = []
        pending_page = None

    for item, _ in document.iterate_items():
        prov = getattr(item, "prov", [])
        if not prov:
            continue
        is_heading = isinstance(item, (SectionHeaderItem, TitleItem))
        is_table = isinstance(item, TableItem)
        content = item.export_to_markdown(doc=document) if is_table else getattr(item, "text", "").strip()
        if not content:
            continue
        boxes = []
        for p in prov:
            page = p.page_no
            if page not in dimensions:
                continue
            width, height = dimensions[page]
            b = p.bbox.to_top_left_origin(height)
            boxes.append(Box(page=page, x0=max(0, b.l / width), y0=max(0, b.t / height),
                             x1=min(1, b.r / width), y1=min(1, b.b / height)))
        page = prov[0].page_no
        if is_heading or is_table:
            flush()
            if is_heading:
                section = content or section
            emit(content, page, "table" if is_table else "heading", boxes)
        else:
            if pending_page is not None and pending_page != page:
                flush()
            pending_page = page
            pending.append((content, boxes))
            if sum(len(t.split()) for t, _ in pending) >= 400:
                flush()
    flush()
    if not chunks:
        raise ValueError("No structured text was extracted from the PDF.")
    return chunks


def ingest() -> dict:
    from app.retrieval.vector_search import build_vector_index
    path = settings.pdf_path
    chunks = extract(path)
    # Publish a new generation only after all index components succeed.
    root = settings.storage_path
    root.mkdir(parents=True, exist_ok=True)
    import uuid
    generation = uuid.uuid4().hex
    target = root / generation
    target.mkdir()
    (target / "chunks.json").write_text(json.dumps([c.model_dump() for c in chunks]), encoding="utf-8")
    build_vector_index(target, chunks)
    manifest = {"generation": generation, "sha256": fingerprint(path), "chunks": len(chunks),
                "embedding_model": settings.embedding_model}
    temporary = root / f"{generation}.json"
    temporary.write_text(json.dumps(manifest), encoding="utf-8")
    temporary.replace(root / "manifest.json")
    return manifest


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--rebuild", action="store_true", help="Rebuild the index from the original PDF")
    parser.parse_args()
    print(json.dumps(ingest(), indent=2))
