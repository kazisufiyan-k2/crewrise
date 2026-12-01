/** Resume model, parser and text renderer. Runs fully in the browser. */

export type SectionKey = "summary" | "skills" | "experience" | "projects" | "education" | "certifications" | "languages" | "other";

export interface Token {
  text: string;
  added?: boolean;
}
export interface Line {
  text: string;
  bullet?: boolean;
  added?: boolean;
  /** skills lines only */
  label?: string;
  tokens?: Token[];
}
export interface Section {
  key: SectionKey;
  title: string;
  lines: Line[];
}
export interface Resume {
  name: string;
  contact: string[];
  sections: Section[];
}

export const SECTION_ORDER: SectionKey[] = ["summary", "skills", "experience", "projects", "education", "certifications", "languages", "other"];

const HEADINGS: [SectionKey, string, string[]][] = [
  ["summary", "Summary", ["summary", "professional summary", "profile", "career objective", "objective", "about me", "career summary"]],
  ["skills", "Skills", ["skills", "technical skills", "key skills", "core skills", "skills and tools", "skills tools", "tools", "tools and skills", "core competencies", "competencies", "software skills"]],
  ["experience", "Experience", ["experience", "work experience", "professional experience", "internship", "internships", "internship experience", "employment", "work history", "experience and internships", "employment history"]],
  ["projects", "Projects", ["projects", "academic projects", "personal projects", "key projects", "project work", "college projects"]],
  ["education", "Education", ["education", "academic", "academics", "qualification", "qualifications", "education and training", "academic qualifications", "educational qualification"]],
  ["certifications", "Certifications", ["certifications", "certification", "certificates", "courses", "training", "courses and certifications"]],
  ["languages", "Languages", ["languages", "language skills", "languages known"]],
  ["other", "Achievements", ["achievements", "awards", "interests", "hobbies", "extra curricular", "extracurricular", "activities", "declaration", "references"]],
];

const normHeading = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function matchHeading(line: string): { key: SectionKey; title: string; rest: string } | null {
  const raw = line.trim();
  if (!raw || raw.length > 80) return null;
  // "Skills: Tally, Excel" on the same line
  const inline = raw.match(/^([A-Za-z &]{3,32})\s*[:\-]\s*(.+)$/);
  if (inline) {
    const n = normHeading(inline[1]);
    for (const [key, title, names] of HEADINGS) if (names.includes(n)) return { key, title: key === "other" ? toTitle(inline[1]) : title, rest: inline[2].trim() };
  }
  const n = normHeading(raw);
  if (raw.split(/\s+/).length > 5) return null;
  for (const [key, title, names] of HEADINGS) if (names.includes(n)) return { key, title: key === "other" ? toTitle(raw.replace(/[:\-]+$/, "")) : title, rest: "" };
  return null;
}

const toTitle = (s: string) => s.trim().toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const BULLET = /^\s*([-•*·▪●◦‣–—]|\u2022|\d{1,2}[.)])\s+/;

function toLine(raw: string): Line {
  const m = raw.match(BULLET);
  return m ? { text: raw.replace(BULLET, "").trim(), bullet: true } : { text: raw.trim() };
}

export function splitTokens(s: string): string[] {
  return s
    .split(/[,;|•·●▪\n]|\s{3,}/)
    .map((t) => t.replace(BULLET, "").trim())
    .filter((t) => t && t.length <= 40);
}

function skillsLine(raw: string): Line[] {
  const text = raw.replace(BULLET, "").trim();
  if (!text) return [];
  const lab = text.match(/^([A-Za-z &/]{2,28}):\s*(.+)$/);
  const label = lab ? lab[1].trim() : undefined;
  const body = lab ? lab[2] : text;
  const toks = splitTokens(body);
  if (!toks.length) return [];
  return [{ text: body, label, tokens: toks.map((t) => ({ text: t })) }];
}

export function parseResume(input: string): Resume {
  const lines = input
    .replace(/\r/g, "")
    .replace(/\u00a0/g, " ")
    .split("\n")
    .map((l) => l.replace(/\t/g, "  ").trimEnd());

  const head: string[] = [];
  const sections: Section[] = [];
  let cur: Section | null = null;

  for (const raw of lines) {
    if (!raw.trim()) continue;
    const h = matchHeading(raw);
    if (h) {
      const existing = sections.find((s) => s.key === h.key && h.key !== "other");
      cur = existing ?? { key: h.key, title: h.title, lines: [] };
      if (!existing) sections.push(cur);
      if (h.rest) pushLine(cur, h.rest);
      continue;
    }
    if (!cur) head.push(raw.trim());
    else pushLine(cur, raw);
  }

  let name = "";
  const contact: string[] = [];
  head.forEach((l, i) => {
    if (i === 0 && l.length <= 50 && !/[@\d]/.test(l)) name = l;
    else contact.push(l);
  });
  if (!name && head.length && !sections.length) name = "";
  return { name, contact, sections };
}

function pushLine(sec: Section, raw: string) {
  if (sec.key === "skills" || sec.key === "languages") {
    const ls = skillsLine(raw);
    if (ls.length) sec.lines.push(...ls);
    return;
  }
  sec.lines.push(toLine(raw));
}

export const lineToText = (l: Line) => (l.tokens ? `${l.label ? l.label + ": " : ""}${l.tokens.map((t) => t.text).join(", ")}` : l.text);

export function resumeToText(r: Resume): string {
  const out: string[] = [];
  if (r.name) out.push(r.name);
  out.push(...r.contact);
  for (const s of r.sections) {
    out.push("", s.title.toUpperCase());
    for (const l of s.lines) out.push((l.bullet ? "- " : "") + lineToText(l));
  }
  return out.join("\n").trim();
}

export const cloneResume = (r: Resume): Resume => structuredClone(r);

export function findSection(r: Resume, key: SectionKey) {
  return r.sections.find((s) => s.key === key);
}
