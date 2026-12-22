from typing import Literal
from pydantic import BaseModel, Field


class Box(BaseModel):
    page: int
    x0: float
    y0: float
    x1: float
    y1: float


class Chunk(BaseModel):
    chunk_id: str
    section_name: str
    pdf_page: int
    printed_page: int | None = None
    chunk_type: Literal["prose", "table", "heading"]
    source_document: str
    text: str
    boxes: list[Box] = Field(default_factory=list)


class Citation(BaseModel):
    section_name: str
    pdf_page: int
    printed_page: int | None
    chunk_id: str


class Claim(BaseModel):
    text: str
    citations: list[Citation]


class Part(BaseModel):
    question: str
    claims: list[Claim] = Field(default_factory=list)
    status: Literal["verified", "insufficient"]


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=4000)


class ChatResponse(BaseModel):
    answer: str
    parts: list[Part]
    evidence_status: Literal["verified", "insufficient"]
    passages: list[Chunk]
    retrieval_method: str = "Vector + BM25 + RRF + cross-encoder"
    generation_mode: Literal["model", "source_excerpts"] = "model"
    latency_ms: float
