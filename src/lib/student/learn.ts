import { SKILL_BY_ID } from "./skills";

export interface PlanWeek {
  week: string;
  title: string;
  items: string[];
}

/** Turns the skills the student wants to learn into a simple weekly plan. */
export function buildLearningPlan(skillIds: string[]): PlanWeek[] {
  return skillIds.slice(0, 6).map((id, i) => {
    const s = SKILL_BY_ID[id];
    return {
      week: `Week ${i + 1}`,
      title: s?.name ?? id,
      items: s?.learn ?? [`Watch one free beginner tutorial on ${s?.name ?? id}`, "Do a small practice task and keep the file", "Add it to your resume only when you can show it"],
    };
  });
}
