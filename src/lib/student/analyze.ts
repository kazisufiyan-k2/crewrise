import { SKILLS, mentions, relatedFound, type SkillDef } from "./skills";
import { lineToText, type Resume, type SectionKey } from "./resume";

export type SkillStatus = "matched" | "unclear" | "missing";
export type Importance = "must" | "nice";

export interface SkillResult {
  skill: SkillDef;
  importance: Importance;
  status: SkillStatus;
  /** short plain reason shown in the Why? popover */
  reason: string;
  /** the resume line that was found, if any */
  evidence?: string;
}

export interface Analysis {
  match: number;
  results: SkillResult[];
  matched: SkillResult[];
  unclear: SkillResult[];
  missing: SkillResult[];
}

const NICE = /(good to have|nice to have|preferred|desirable|bonus|an advantage|is a plus|optional|added advantage)/i;
const MUST_HEAD = /^(requirements?|responsibilities|key skills|skills required|what you|must have|required|you will)/i;

/** Read a job post and list the skills it asks for. */
export function extractJdSkills(jd: string): { skill: SkillDef; importance: Importance }[] {
  const lines = jd.replace(/\r/g, "").split("\n");
  const found = new Map<string, Importance>();
  let mode: Importance = "must";
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const isHead = line.length < 60 && /[:：]$/.test(line);
    if (isHead || line.length < 40) {
      if (NICE.test(line)) mode = "nice";
      else if (MUST_HEAD.test(line)) mode = "must";
    }
    const lineMode: Importance = NICE.test(line) ? "nice" : mode;
    for (const s of SKILLS) {
      if (!mentions(line, s)) continue;
      const prev = found.get(s.id);
      if (!prev || (prev === "nice" && lineMode === "must")) found.set(s.id, lineMode);
    }
  }
  return SKILLS.filter((s) => found.has(s.id)).map((skill) => ({ skill, importance: found.get(skill.id)! }));
}

const WEAK_WORDS = /\b(basic|basics|knowledge of|knowledge in|familiar|familiarity|exposure|beginner|learning|currently learning|theory|aware of|awareness|elementary)\b/i;
const STRONG_SECTIONS: SectionKey[] = ["skills", "experience", "projects", "certifications", "languages"];
const SECTION_NAME: Record<SectionKey, string> = {
  summary: "Summary",
  skills: "Skills",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  certifications: "Certifications",
  languages: "Languages",
  other: "other part",
};

function evaluate(resume: Resume, skill: SkillDef): { status: SkillStatus; reason: string; evidence?: string } {
  let weak: { reason: string; evidence: string } | null = null;
  let related: { reason: string; evidence: string } | null = null;

  const headText = [resume.name, ...resume.contact].join(" ");
  void headText;

  for (const sec of resume.sections) {
    for (const line of sec.lines) {
      const text = lineToText(line);
      if (mentions(text, skill)) {
        const weakWord = WEAK_WORDS.test(text) && !line.tokens;
        const strongSection = STRONG_SECTIONS.includes(sec.key);
        if (strongSection && !weakWord) {
          return { status: "matched", reason: `Found in your ${SECTION_NAME[sec.key]} section.`, evidence: text };
        }
        if (!weak) {
          weak = {
            reason: weakWord ? `Mentioned with a weak word like "basic" or "knowledge of" in ${SECTION_NAME[sec.key]}.` : `Only mentioned in your ${SECTION_NAME[sec.key]} part, not shown as a skill or work.`,
            evidence: text,
          };
        }
      } else if (!related) {
        const rel = relatedFound(text, skill);
        if (rel) related = { reason: `${rel} is on your resume, but ${skill.name} is not written clearly.`, evidence: text };
      }
    }
  }
  if (weak) return { status: "unclear", ...weak };
  if (related) return { status: "unclear", ...related };
  return { status: "missing", reason: "Not found anywhere on your resume." };
}

const CREDIT: Record<SkillStatus, number> = { matched: 1, unclear: 0.4, missing: 0 };

export function analyze(resume: Resume, jd: string): Analysis {
  const wanted = extractJdSkills(jd);
  const results: SkillResult[] = wanted.map(({ skill, importance }) => ({ skill, importance, ...evaluate(resume, skill) }));
  const total = results.reduce((a, r) => a + (r.importance === "must" ? 1 : 0.5), 0);
  const got = results.reduce((a, r) => a + (r.importance === "must" ? 1 : 0.5) * CREDIT[r.status], 0);
  const match = total ? Math.round((got / total) * 100) : 0;
  return {
    match,
    results,
    matched: results.filter((r) => r.status === "matched"),
    unclear: results.filter((r) => r.status === "unclear"),
    missing: results.filter((r) => r.status === "missing"),
  };
}
