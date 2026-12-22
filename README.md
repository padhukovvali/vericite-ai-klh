# VeriCite AI

An evidence-first academic regulations assistant for GENesis AI 1.0. The only knowledge source is the original KLH Y25 B.Tech AI and Data Science PDF.

## Source required

Place the original file at `backend/data/Problem 1 KLH_Document.pdf`. It was not supplied during development. No regulations or benchmark results are bundled.

## Quick start on macOS

Use Python 3.11 or 3.12 and Node.js 20 or 22. From the project directory run the following commands in zsh.

```zsh
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
cp .env.example .env
```

Edit `.env` and set `LLM_BASE_URL` to your OpenAI compatible API base URL including its version path, `LLM_MODEL` to the model name and `LLM_API_KEY` to its key. Keep the key on the backend. The provider must support JSON object responses.

After placing the PDF, build the index and start the API.

```zsh
python -m app.ingestion.ingest --rebuild
python -m uvicorn main:app --reload --port 8000
```

In a second terminal, from the project directory run the following commands.

```zsh
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The first ingestion downloads model weights and may take time and significant disk space. The cross encoder downloads on first use. The About page can rebuild the index and open the evaluation dashboard.

## Checks

From the backend directory with the virtual environment active run `python -m pytest -q`. From the frontend directory run `npm run build`. Use About → Evaluation → Run benchmark after configuring the source and provider.

## Scope and limitations

Answers consist of excerpts selected by the language model and checked against retrieved source text. Matching text validates provenance, not whether the excerpt fully answers the question. Review the cited page for context and exceptions. Printed page numbers are reported only when a single standalone number is detected in the bottom margin. Check page mappings against the original after ingestion. The default reranking cutoff is provisional and needs calibration on the source document.

The attendance simulator compares a source extracted general threshold only. Exceptions require reading the cited rule. The benchmark reports citation metadata checks and latency. Retrieval relevance needs human labels before precision or recall can be reported.

See `docs/setup.md`, `docs/architecture.md` and `docs/evaluation.md` for details.
