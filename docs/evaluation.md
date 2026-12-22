# Evaluation

Open About → Evaluation and run the benchmark. The runner executes the ten official questions and additional stress questions against the live index and configured provider. It stores a report only when the run completes. The dashboard displays answers, passages, source matching status, citation metadata checks and elapsed time.

Citation checks confirm that returned references correspond to retrieved chunks. Source matching checks that selected excerpts occur in those chunks. Neither check establishes that the answer is complete or that retrieval is relevant. Review each result against the PDF. Label relevant chunks independently before calculating retrieval precision or recall.

The hostel curfew stress question is intended to check rejection. Review its result manually along with mixed answerable and unsupported questions. No expected regulation answers are embedded in the application.

## Optional relevance labels

To measure retrieval precision and recall, create `backend/storage/relevance_labels.json` containing an object mapping each benchmark question to an array of independently reviewed relevant chunk IDs. Copy IDs from the indexed chunks or evaluation passages. The report calculates precision and recall for the returned set when labels exist. Without labels the dashboard reports that relevance has not been measured.
