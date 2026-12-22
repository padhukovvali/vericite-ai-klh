from app.core.models import Chunk
from app.generation import answer_generator as module


def test_partial_answer_uses_only_valid_quotes(monkeypatch):
    monkeypatch.setattr(module.settings, "llm_base_url", "test")
    monkeypatch.setattr(module.settings, "llm_model", "test")
    monkeypatch.setattr(module.settings, "llm_api_key", "test")
    chunk = Chunk(chunk_id="sample", section_name="Sample", pdf_page=1,
                  chunk_type="prose", source_document="sample.pdf",
                  text="A sample sentence is present in the source.")
    monkeypatch.setattr(module, "index", lambda: None)
    monkeypatch.setattr(module, "decompose", lambda q: ["First part", "Second part"])
    monkeypatch.setattr(module, "retrieve", lambda q: [chunk] if q == "First part" else [])
    monkeypatch.setattr(module, "complete", lambda *args: {"claims": [
        {"chunk_id": "sample", "text": chunk.text},
        {"chunk_id": "sample", "text": "This claim has no source."}]})
    result = module.answer("A compound question")
    assert result.parts[0].status == "verified"
    assert len(result.parts[0].claims) == 1
    assert result.parts[1].status == "insufficient"
    assert result.evidence_status == "insufficient"
    assert module.UNAVAILABLE in result.answer
