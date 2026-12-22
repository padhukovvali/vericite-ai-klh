import logging
from threading import Lock, Thread
from typing import Literal
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field, ValidationError
from app.core.config import settings
from app.core.models import ChatRequest, ChatResponse
from app.generation.answer_generator import answer
from app.generation.provider import ProviderUnavailable
from app.ingestion.ingest import ingest
from app.evaluation import benchmark
from app.query.simulator import attendance

router = APIRouter(prefix="/api")
log = logging.getLogger(__name__)
ingest_lock = Lock()
benchmark_lock = Lock()
benchmark_state = {"state": "idle", "error": None}


def failure(exc):
    if isinstance(exc, (FileNotFoundError, ProviderUnavailable, RuntimeError)):
        return HTTPException(status_code=503, detail=str(exc))
    if isinstance(exc, (ValueError, ValidationError)):
        return HTTPException(status_code=400, detail="Invalid input or document data.")
    log.exception("Request failed")
    return HTTPException(status_code=500, detail="Operation failed. Check the backend logs.")


@router.get("/health")
def health():
    from app.retrieval.engine import index
    try:
        index()
        ready, reason = True, None
    except (FileNotFoundError, RuntimeError, ValueError) as exc:
        ready, reason = False, str(exc)
    return {"status": "ok", "pdf_present": settings.pdf_path.is_file(), "index_ready": ready,
            "reason": reason, "llm_configured": bool(settings.llm_base_url and settings.llm_model and settings.llm_api_key)}


@router.get("/document/info")
def document_info():
    import fitz
    if not settings.pdf_path.is_file():
        return {"available": False, "pages": 0, "name": settings.pdf_path.name}
    try:
        with fitz.open(settings.pdf_path) as pdf:
            return {"available": True, "pages": len(pdf), "name": settings.pdf_path.name}
    except Exception as exc:
        raise failure(exc)


@router.get("/document/file")
def document_file():
    if not settings.pdf_path.is_file():
        raise HTTPException(404, "Original PDF is missing.")
    return FileResponse(settings.pdf_path, media_type="application/pdf")


@router.get("/document/page/{page}")
def document_page(page: int):
    import fitz
    if not settings.pdf_path.is_file():
        raise HTTPException(404, "Original PDF is missing.")
    with fitz.open(settings.pdf_path) as pdf:
        if page < 1 or page > len(pdf):
            raise HTTPException(404, "Page does not exist.")
        p = pdf[page - 1]
        from app.ingestion.ingest import printed_number
        return {"pdf_page": page, "printed_page": printed_number(p), "width": p.rect.width, "height": p.rect.height}


@router.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    try:
        return answer(request.question)
    except Exception as exc:
        raise failure(exc)


@router.post("/ingest")
def ingest_document():
    if not ingest_lock.acquire(blocking=False):
        raise HTTPException(409, "An ingestion is already running.")
    try:
        return ingest()
    except Exception as exc:
        raise failure(exc)
    finally:
        ingest_lock.release()


class AttendanceRequest(BaseModel):
    percent: float = Field(ge=0, le=100)


@router.post("/simulate/attendance")
def simulate(request: AttendanceRequest):
    try:
        return attendance(request.percent)
    except Exception as exc:
        raise failure(exc)


@router.get("/evaluation/results")
def evaluation_results():
    return {**benchmark.latest(), "run": dict(benchmark_state)}


@router.post("/evaluation/run")
def run_evaluation():
    from app.retrieval.engine import index
    try:
        index()
    except Exception as exc:
        raise failure(exc)
    if not benchmark_lock.acquire(blocking=False):
        raise HTTPException(409, "Benchmark is already running.")

    def worker():
        benchmark_state.update(state="running", error=None)
        try:
            benchmark.run()
            benchmark_state.update(state="complete", error=None)
        except Exception as exc:
            log.exception("Benchmark failed")
            benchmark_state.update(state="failed", error=str(exc))
        finally:
            benchmark_lock.release()
    Thread(target=worker, daemon=True).start()
    return {"state": "running"}


@router.get("/dashboard")
def dashboard():
    from collections import Counter
    from app.retrieval.engine import index
    try:
        _, chunks, _ = index()
    except (FileNotFoundError, RuntimeError, ValueError):
        return {"indexed": False, "passages": None, "sections": []}
    counts = Counter(c.section_name for c in chunks.values())
    first_page = " ".join(c.text for c in chunks.values() if c.pdf_page == 1).lower()
    warning = ("The source appears to be a course handout. Please verify it is the Y25 academic regulations PDF."
               if "course handout" in first_page else None)
    return {"indexed": True, "source_warning": warning, "passages": len(chunks),
            "sections": [{"name": name, "passages": count} for name, count in counts.most_common()]}


@router.post("/document/upload")
async def upload_document(request: Request, replace: bool = False):
    import fitz
    import os
    import tempfile
    if settings.pdf_path.exists() and not replace:
        raise HTTPException(409, "The original PDF already exists. Confirm replacement first.")
    data = bytearray()
    async for piece in request.stream():
        data.extend(piece)
        if len(data) > 50 * 1024 * 1024:
            raise HTTPException(413, "PDF must be smaller than 50 MB.")
    try:
        with fitz.open(stream=bytes(data), filetype="pdf") as pdf:
            if not pdf.is_pdf or len(pdf) < 1 or pdf.needs_pass:
                raise ValueError("Invalid PDF")
    except Exception:
        raise HTTPException(400, "Choose a readable, unencrypted PDF.")
    settings.pdf_path.parent.mkdir(parents=True, exist_ok=True)
    fd, name = tempfile.mkstemp(dir=settings.pdf_path.parent, suffix=".tmp")
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        # Link publishes the file without replacing an existing original.
        if replace and settings.pdf_path.exists():
            import hashlib
            import shutil
            backup_dir = settings.storage_path / "source-backups"
            backup_dir.mkdir(parents=True, exist_ok=True)
            digest = hashlib.sha256(settings.pdf_path.read_bytes()).hexdigest()
            shutil.copy2(settings.pdf_path, backup_dir / (digest + ".pdf"))
            os.replace(name, settings.pdf_path)
        else:
            os.link(name, settings.pdf_path)
    except FileExistsError:
        raise HTTPException(409, "The original PDF already exists.")
    finally:
        if os.path.exists(name):
            os.unlink(name)
    return {"name": settings.pdf_path.name}


class RuleSearch(BaseModel):
    question: str = Field(min_length=2, max_length=1000)


@router.post("/rules/search")
def search_rules(request: RuleSearch):
    from app.retrieval.engine import retrieve
    try:
        return {"passages": retrieve(request.question)}
    except Exception as exc:
        raise failure(exc)


@router.post("/simulate/grade")
def simulate_grade(request: AttendanceRequest):
    from app.query.grade_lookup import lookup
    from app.retrieval.engine import retrieve
    try:
        chunks = retrieve("Absolute grading percentage marks range letter grade grade point table")
        return lookup(request.percent, chunks)
    except Exception as exc:
        raise failure(exc)
