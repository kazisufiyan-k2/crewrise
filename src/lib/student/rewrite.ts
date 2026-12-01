import { SKILL_BY_ID, canonicalCase, mentions } from "./skills";
import { cloneResume, findSection, SECTION_ORDER, type Line, type Resume, type Section, type SectionKey } from "./resume";

export interface Addition {
  skillId: string;
  /** optional short line written by the student about where they used it */
  proof?: string;
}

const PRESENT_TO_PAST: Record<string, string> = {
  use: "Used", used: "Used", make: "Made", made: "Made", prepare: "Prepared", file: "Filed", handle: "Handled", manage: "Managed", do: "Completed", did: "Completed", done: "Completed",
  work: "Worked", worked: "Worked", create: "Created", build: "Built", built: "Built", help: "Helped", helped: "Helped", write: "Wrote", wrote: "Wrote", check: "Checked", maintain: "Maintained", enter: "Entered", record: "Recorded", learn: "Learned", learned: "Learned",
};

/** Turn a casual line into a clean resume bullet. Never adds facts. */
export function polishProof(raw: string, skillId: string): string {
  let t = raw.trim().replace(/\s+/g, " ");
  if (!t) return "";
  t = t.replace(/\b(basically|just|actually|like|very|really)\b\s*/gi, "").trim();
  t = t.replace(/^(i have|i've|i had|i)\s+/i, "");
  t = t.replace(/^(have|had)\s+/i, "");
  const first = t.split(" ")[0].toLowerCase();
  if (PRESENT_TO_PAST[first]) t = PRESENT_TO_PAST[first] + t.slice(first.length);
  else t = t.charAt(0).toUpperCase() + t.slice(1);
  t = t.replace(/\bmy\s+/gi, "the ");
  t = canonicalCase(t);
  t = t.replace(/\s+([,.;])/g, "$1").replace(/[.\s]+$/, "");
  if (t.length > 170) t = t.slice(0, 167).replace(/\s+\S*$/, "");
  const skill = SKILL_BY_ID[skillId];
  if (skill && !mentions(t, skill)) t += ` (${skill.name})`;
  return t + ".";
}

const WORK_WORDS = /\b(intern|internship|job|company|firm|office|shop|worked|client|clients|employer|part[- ]time|team|store|business)\b/i;

function ensureSection(r: Resume, key: SectionKey, title: string): Section {
  const have = findSection(r, key);
  if (have) return have;
  const sec: Section = { key, title, lines: [] };
  const idx = (k: SectionKey) => SECTION_ORDER.indexOf(k);
  let at = r.sections.findIndex((s) => idx(s.key) > idx(key));
  if (at === -1) at = r.sections.length;
  r.sections.splice(at, 0, sec);
  return sec;
}

/** Build the "After" resume. Only the skills the student confirmed are added. */
export function buildAfter(before: Resume, additions: Addition[]): Resume {
  const after = cloneResume(before);
  for (const add of additions) {
    const skill = SKILL_BY_ID[add.skillId];
    if (!skill) continue;

    const skills = ensureSection(after, "skills", "Skills");
    const alreadyListed = skills.lines.some((l) => l.tokens?.some((t) => mentions(t.text, skill)));
    if (!alreadyListed) {
      let line = skills.lines.find((l) => l.tokens && !l.label);
      if (!line) {
        line = { text: "", tokens: [], label: skills.lines.length ? "Also" : undefined };
        skills.lines.push(line);
      }
      line.tokens!.push({ text: skill.name, added: true });
    }

    const proof = add.proof ? polishProof(add.proof, skill.id) : "";
    if (proof) {
      const target: SectionKey = WORK_WORDS.test(add.proof ?? "") ? "experience" : skill.home;
      const sec = ensureSection(after, target, target === "experience" ? "Experience" : "Projects");
      const bullet: Line = { text: proof, bullet: true, added: true };
      sec.lines.push(bullet);
    }
  }
  return after;
}

export const countAdded = (r: Resume) =>
  r.sections.reduce((n, s) => n + s.lines.reduce((m, l) => m + (l.added ? 1 : 0) + (l.tokens?.filter((t) => t.added).length ?? 0), 0), 0);
