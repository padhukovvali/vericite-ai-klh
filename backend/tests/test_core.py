from pathlib import Path
import pytest
from app.core.models import Chunk
from app.ingestion.ingest import extract, split_prose
from app.retrieval.fusion import reciprocal_rank_fusion
from app.retrieval.bm25_search import tokenize
from app.verification.grounding import validate_claims


@pytest.fixture
def chunk():
    return Chunk(chunk_id="sample", section_name="Sample section", pdf_page=2,
                 printed_page=3, chunk_type="prose", source_document="sample.pdf",
                 text="The sample sentence contains a distinctive phrase.")


def test_chunk_overlap():
    words = [str(i) for i in range(12)]
    parts = split_prose(" ".join(words), size=5, overlap=2)
    assert parts[0].split()[-2:] == parts[1].split()[:2]
    assert parts[-1].split()[-1] == "11"


def test_missing_pdf(tmp_path):
    with pytest.raises(FileNotFoundError):
        extract(tmp_path / "missing.pdf")


def test_fusion_deduplicates():
    result = reciprocal_rank_fusion(["a", "b", "a"], ["b", "c"])
    assert result[0] == "b"
    assert set(result) == {"a", "b", "c"}


def test_numeric_tokenization():
    assert tokenize("85% and 12 credits") == ["85%", "and", "12", "credits"]


def test_citations_are_built_from_source(chunk):
    claims = validate_claims([{"chunk_id": "sample", "text": "The sample sentence contains a distinctive phrase.",
                               "pdf_page": 99}], [chunk])
    assert claims[0].citations[0].pdf_page == 2
    assert claims[0].citations[0].printed_page == 3


def test_invented_claims_and_ids_rejected(chunk):
    assert not validate_claims([{"chunk_id": "sample", "text": "An invented statement is rejected."},
                                {"chunk_id": "other", "text": chunk.text}], [chunk])
