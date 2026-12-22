from fastapi.testclient import TestClient
from main import app
from app.core.config import settings
from app.query import decomposer


def test_missing_source_is_reported(monkeypatch, tmp_path):
    monkeypatch.setattr(settings, "pdf_path", tmp_path / "missing.pdf")
    client = TestClient(app)
    health = client.get("/api/health").json()
    assert not health["pdf_present"]
    assert not health["index_ready"]
    response = client.post("/api/chat", json={"question": "What is the hostel curfew?"})
    assert response.status_code == 503


def test_simple_question_does_not_call_provider(monkeypatch):
    def unexpected(*args):
        raise AssertionError("Unexpected decomposition call")
    monkeypatch.setattr(decomposer, "complete", unexpected)
    assert decomposer.decompose("What is the attendance requirement?") == ["What is the attendance requirement?"]
