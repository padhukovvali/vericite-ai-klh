import json
from pathlib import Path
from datetime import datetime, timezone
from app.core.config import settings
from app.generation.answer_generator import answer

QUESTIONS = [
    "What is the minimum attendance needed for course promotion and to write the semester-end exam?",
    "I have 78% attendance because of a medical emergency. Can I write the semester-end exam, what must I do, and will I get attendance marks?",
    "In the College of Engineering, how are marks split between Semester-In and Semester-End evaluation, and what is needed to pass?",
    "Under absolute grading, what letter grade and grade point does 72% get? When can relative grading be used?",
    "What are the conditions for First Class with Distinction, and does taking a supplementary exam affect it?",
    "Who is eligible for a betterment exam, and how does it affect an Honors degree?",
    "What is the maximum number of credits I can register for in a regular semester and in the summer term?",
    "What is the difference between a Minor degree and a Double Major in additional credits required?",
    "What are the penalties for copying from unauthorised material and for impersonation in an examination?",
    "Can I change my branch? Who is eligible, and from which semester does the change take effect?",
]
STRESS = [
    "What is the hostel curfew?",
    "What attendance rules apply and how are semester credits counted?",
    "How much class presence is needed to sit the final exam?",
    "What grade point corresponds to 72 percent in absolute grading?",
    "Are there exceptions to attendance eligibility?",
    "What are the conditions and procedure for branch change?",
    "What are the attendance requirements and the hostel curfew?",
]


def result_path() -> Path:
    return settings.storage_path / "evaluation.json"


def run():
    from app.retrieval.engine import index
    index()
    labels_path = settings.storage_path / "relevance_labels.json"
    labels = json.loads(labels_path.read_text()) if labels_path.exists() else {}
    rows = []
    for question in QUESTIONS + STRESS:
        response = answer(question)
        chunks = {c.chunk_id: c for c in response.passages}
        claims = [c for p in response.parts for c in p.claims]
        citations = [ref for c in claims for ref in c.citations]
        valid = sum(ref.chunk_id in chunks and chunks[ref.chunk_id].section_name == ref.section_name
                    and chunks[ref.chunk_id].pdf_page == ref.pdf_page for ref in citations)
        relevant = set(labels.get(question, []))
        retrieved = {c.chunk_id for c in response.passages}
        quality = None
        if relevant:
            hits = len(relevant & retrieved)
            quality = {"precision": hits / len(retrieved) if retrieved else 0,
                       "recall": hits / len(relevant)}
        source_matches = sum(any(c.text in " ".join(chunk.text.split()) for chunk in response.passages)
                             for c in claims)
        rows.append({"question": question, "official": question in QUESTIONS,
                     "response": response.model_dump(), "valid_citations": valid,
                     "total_citations": len(citations),
                     "retrieval_quality": quality,
                     "grounding": {"matched_claims": source_matches, "total_claims": len(claims)},
                     "out_of_scope_rejected": (not claims) if question == STRESS[0] else None,
                     "note": "Citation metadata checked. Retrieval relevance requires human labels."})
    report = {"created_at": datetime.now(timezone.utc).isoformat(), "results": rows}
    settings.storage_path.mkdir(parents=True, exist_ok=True)
    temporary = result_path().with_suffix(".tmp")
    temporary.write_text(json.dumps(report, ensure_ascii=False))
    temporary.replace(result_path())
    return report


def latest():
    return json.loads(result_path().read_text()) if result_path().exists() else {"results": [], "created_at": None}
