import type { GradeResult, WorkTask } from "../types";

export const RAW_TEST_INPUT =
  "give them a short retrieval task. they should wire a small RAG pipeline over a 20-doc set, show citations, and write a note on failure cases. 2 hours max";

export const FORMATTED_TASK: WorkTask = {
  title: "Retrieval assistant work test",
  goal: "Show that you can build a small, reliable RAG pipeline and explain where it fails.",
  steps: [
    "Use the provided 20-document set (product FAQs and policy notes).",
    "Build a simple retrieval pipeline that answers 8 fixed questions with citations.",
    "Record precision and at least one failure case where the model over-claims.",
    "Write a short note on what you would improve with more time.",
  ],
  deliverable: "A short repo or notebook, a results table, and a one-page note.",
  time: "2 hours",
  rubric: [
    { item: "Retrieval quality and citations", weight: 35 },
    { item: "Clear evaluation of the 8 questions", weight: 30 },
    { item: "Honest failure analysis", weight: 20 },
    { item: "Clear notes for the hiring manager", weight: 15 },
  ],
};

export const SUBMISSION = {
  candidate: "Ananya Rao",
  candidateId: "ananya-rao",
  submitted: "Today, 11:28",
  timeTaken: "1 h 51 min",
  files: [
    { name: "rag-worktest.ipynb", size: "126 KB" },
    { name: "results-table.csv", size: "6 KB" },
  ],
  note: "Used a small embedding index and a rerank step. Question 6 cited the wrong policy paragraph — I flagged it and added a simple overlap check. Would add a human review queue next.",
};

export const GRADE: GradeResult = {
  score: 88,
  checks: [
    { ok: true, text: "Citations are present for all 8 answers" },
    { ok: true, text: "Flagged the wrong-paragraph failure on question 6" },
    { ok: true, text: "Results table is easy to review" },
    { ok: "warn", text: "No latency numbers, only quality notes" },
    { ok: true, text: "Improvement note is specific and practical" },
  ],
  reasons: [
    { kind: "plus", text: "32 of 35 on retrieval and citations" },
    { kind: "plus", text: "28 of 30 on the evaluation table" },
    { kind: "plus", text: "18 of 20 on failure analysis" },
    { kind: "minus", text: "10 of 15 on notes — useful, but no latency snapshot" },
  ],
};
