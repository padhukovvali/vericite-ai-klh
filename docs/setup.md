# Setup and operation

Follow the commands in the README. Use Python 3.11 or 3.12 because the machine learning dependencies may not yet support newer versions.

## Source and index

The PDF must be named exactly `Problem 1 KLH_Document.pdf` and placed in `backend/data`. Run `python -m app.ingestion.ingest --rebuild` from backend after replacing the PDF or changing the embedding model. The API rejects a stale index. Older index generations remain in storage for inspection and can be removed when the server is stopped.

## Configuration

Copy `.env.example` to `.env` in backend. Set the provider URL, model and key. Retrieval candidate count, top K, model names and reranking cutoff can be adjusted there. The model downloads require network access on first use. The default configuration is intended for local development.

## Troubleshooting

The health endpoint at `/api/health` reports source and index readiness. A missing provider configuration prevents answer generation. If extraction fails, inspect the backend logs and verify the original PDF opens in a PDF viewer. Scanned pages may require OCR and manual review.
