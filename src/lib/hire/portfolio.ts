import type { Candidate } from "../types";
import type { ContactInfo } from "./types";

export interface Portfolio {
  github?: string;
  linkedin?: string;
  cv?: string;
  email?: string;
  whatsapp?: string;
}

/** Sample links for the labelled demo people. Live Crustdata fields on the candidate win. */
const SAMPLES: Record<string, Portfolio> = {
  "ananya-rao": {
    github: "https://github.com/example-ananya",
    linkedin: "https://www.linkedin.com/in/example-ananya",
    cv: "https://portfolio.example.in/ananya-rao/cv.pdf",
    email: "ananya.rao@example.com",
  },
  "kabir-sen": {
    github: "https://github.com/example-kabir",
    linkedin: "https://www.linkedin.com/in/example-kabir",
    cv: "https://portfolio.example.in/kabir-sen/cv.pdf",
  },
  "riya-kapoor": {
    github: "https://github.com/example-riya",
    linkedin: "https://www.linkedin.com/in/example-riya",
    cv: "https://portfolio.example.in/riya-kapoor/cv.pdf",
    email: "riya.kapoor@example.com",
    whatsapp: "9876543210",
  },
  "priya-desai": {
    linkedin: "https://www.linkedin.com/in/example-priya",
    cv: "https://portfolio.example.in/priya-desai/cv.pdf",
    email: "priya.desai@example.com",
  },
};

function fromEvidence(c: Candidate): Portfolio {
  const github = c.evidence.find((e) => e.url.includes("github.com"))?.url;
  const linkedin = c.evidence.find((e) => e.url.includes("linkedin.com"))?.url;
  const cv = c.evidence.find((e) => e.url !== github && e.url !== linkedin)?.url;
  return { github, linkedin, cv };
}

function pick(...values: (string | undefined)[]): string | undefined {
  return values.find((v) => v && v.trim())?.trim();
}

export function portfolioOf(c: Candidate, saved?: ContactInfo): Portfolio {
  const sample = SAMPLES[c.id] ?? {};
  const evidence = fromEvidence(c);
  return {
    github: pick(saved?.github, c.github, sample.github, evidence.github),
    linkedin: pick(saved?.linkedin, c.linkedin, sample.linkedin, evidence.linkedin),
    cv: pick(saved?.cv, c.cv, sample.cv, evidence.cv),
    email: pick(saved?.email, c.email, sample.email),
    whatsapp: pick(saved?.whatsapp, c.whatsapp, sample.whatsapp),
  };
}

export function waLink(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "");
  const n = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
