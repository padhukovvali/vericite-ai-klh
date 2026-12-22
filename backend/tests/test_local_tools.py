from fastapi.testclient import TestClient
from app.core.config import settings
from app.core.models import Chunk
from app.generation.answer_generator import local_overlap
from main import app


def test_local_overlap_rejects_unrelated_topic():
    chunk = Chunk(chunk_id="sample", section_name="Example", pdf_page=1,
                  chunk_type="prose", source_document="sample.pdf", text="Apples and oranges are fruit.")
    assert not local_overlap("What is the hostel curfew?", chunk)
    assert local_overlap("Which apples and oranges?", chunk)


def test_upload_preserves_original(monkeypatch, tmp_path):
    import fitz
    pdf = fitz.open()
    pdf.new_page()
    content = pdf.tobytes()
    pdf.close()
    path = tmp_path / "original.pdf"
    monkeypatch.setattr(settings, "pdf_path", path)
    client = TestClient(app)
    assert client.post("/api/document/upload", content=content).status_code == 200
    assert path.read_bytes() == content
    assert client.post("/api/document/upload", content=content).status_code == 409
    assert client.post("/api/document/upload", content=b"invalid").status_code == 409


def test_upload_rejects_non_pdf(monkeypatch, tmp_path):
    monkeypatch.setattr(settings, "pdf_path", tmp_path / "original.pdf")
    response = TestClient(app).post("/api/document/upload", content=b"invalid")
    assert response.status_code == 400
