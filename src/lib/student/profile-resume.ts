/**
 * Build an ATS-friendly, single-column resume from a RiseCrew profile.
 * The same Resume drives the on-site preview (ResumePaper), the PDF and the Word file,
 * so what the student sees is exactly what they download and what a hiring team gets.
 */
import { resumeToText, type Line, type Resume, type Section } from "./resume";

export interface ProfileLike {
  name?: string;
  email?: string;
  headline?: string;
  about?: string;
  city?: string;
  phone?: string;
  github?: string;
  linkedin?: string;
  portfolio?: string;
  skills?: string[];
  education?: { school?: string; degree?: string; branch?: string; year?: string; cgpa?: string } | null;
  experience?: { company?: string; role?: string; type?: string; start?: string; end?: string; dates?: string; location?: string; description?: string }[];
  projects?: { name?: string; title?: string; tech?: string; overview?: string; description?: string; github?: string; live?: string; link?: string; dates?: string }[];
  certifications?: { name?: string; issuer?: string; year?: string }[];
  languages?: string[];
}

const t = (v?: string | null) => (v ?? "").toString().replace(/\s+/g, " ").trim();
const join = (parts: (string | undefined)[], sep: string) => parts.map(t).filter(Boolean).join(sep);
const prettyUrl = (url?: string) => t(url).replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");

function phoneText(raw?: string) {
  const d = t(raw).replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) return `+91 ${d.slice(2, 7)} ${d.slice(7)}`;
  if (d.length === 10) return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
  return t(raw);
}

function bullets(text?: string): Line[] {
  return t(text ? text.replace(/\n/g, "\u0000") : "")
    .split("\u0000")
    .map((s) => s.replace(/^\s*[-•*]\s*/, "").trim())
    .filter(Boolean)
    .map((s) => ({ text: /[.!?]$/.test(s) ? s : `${s}.`, bullet: true }));
}

export function hasProfileResume(p: ProfileLike | null | undefined) {
  if (!p || !t(p.name)) return false;
  return Boolean(p.experience?.length || p.projects?.length || t(p.education?.school) || (p.skills?.length || 0) >= 3);
}

export function profileToResume(p: ProfileLike): Resume {
  const contact = [
    t(p.headline),
    join([p.city, phoneText(p.phone), p.email], " | "),
    join([prettyUrl(p.github), prettyUrl(p.linkedin), prettyUrl(p.portfolio)], " | "),
  ].filter(Boolean);

  const sections: Section[] = [];
  const add = (key: Section["key"], title: string, lines: Line[]) => {
    if (lines.length) sections.push({ key, title, lines });
  };

  add("summary", "Summary", t(p.about) ? [{ text: t(p.about) }] : []);

  const skills = (p.skills || []).map(t).filter(Boolean);
  add("skills", "Skills", skills.length ? [{ text: skills.join(", "), tokens: skills.map((s) => ({ text: s })) }] : []);

  const exp: Line[] = [];
  for (const e of p.experience || []) {
    if (!t(e.company) && !t(e.role)) continue;
    const dates = join([e.start, e.end], " - ") || t(e.dates);
    const kind = t(e.type) && !/full-?time/i.test(t(e.type)) && !t(e.role).toLowerCase().includes(t(e.type).toLowerCase().slice(0, 6)) ? ` (${t(e.type)})` : "";
    exp.push({ text: join([join([`${t(e.role)}${kind}`, e.company], ", "), e.location, dates], " | ") });
    exp.push(...bullets(e.description));
  }
  add("experience", "Experience", exp);

  const proj: Line[] = [];
  for (const pr of p.projects || []) {
    const name = t(pr.name || pr.title);
    if (!name) continue;
    proj.push({ text: join([name, pr.tech, pr.dates], " | ") });
    const ov = t(pr.overview), desc = t(pr.description);
    if (ov) proj.push(...bullets(pr.overview));
    if (desc && desc !== ov) proj.push(...bullets(pr.description));
    const links = join([pr.github || pr.link ? `Code: ${prettyUrl(pr.github || pr.link)}` : "", pr.live ? `Live: ${prettyUrl(pr.live)}` : ""], " | ");
    if (links) proj.push({ text: links, bullet: true });
  }
  add("projects", "Projects", proj);

  const e = p.education || {};
  const edu: Line[] = [];
  if (t(e.school) || t(e.degree)) {
    edu.push({ text: join([join([e.degree, e.branch], ", "), e.school, t(e.year) ? `Graduating ${t(e.year)}` : ""], " | ") });
    if (t(e.cgpa)) edu.push({ text: `CGPA: ${t(e.cgpa)} / 10`, bullet: true });
  }
  add("education", "Education", edu);

  const certs: Line[] = (p.certifications || [])
    .filter((c) => t(c.name))
    .map((c) => ({ text: join([c.name, c.issuer, c.year], " | "), bullet: true }));
  add("certifications", "Certifications", certs);

  const langs = (p.languages || []).map(t).filter(Boolean);
  add("languages", "Languages", langs.length ? [{ text: langs.join(", "), tokens: langs.map((s) => ({ text: s })) }] : []);

  return { name: t(p.name), contact, sections };
}

export const profileToResumeText = (p: ProfileLike) => resumeToText(profileToResume(p));
