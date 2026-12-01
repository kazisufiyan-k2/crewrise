import type { BoardColumnId, BoardStage } from "../types";

const COLUMN_OF: Record<BoardStage, BoardColumnId> = {
  sourced: "sourced",
  worktest: "test-sent",
  "test-sent": "test-sent",
  submitted: "submitted",
  verified: "ai-reviewed",
  "ai-reviewed": "ai-reviewed",
  interview: "technical",
  technical: "technical",
  hr: "hr",
  offer: "offer",
  joined: "joined",
};

export function columnOf(stage: BoardStage): BoardColumnId {
  return COLUMN_OF[stage] ?? "sourced";
}

const RANK: BoardColumnId[] = ["sourced", "test-sent", "submitted", "ai-reviewed", "technical", "hr", "offer", "joined"];

export function columnRank(stage: BoardStage): number {
  return RANK.indexOf(columnOf(stage));
}
