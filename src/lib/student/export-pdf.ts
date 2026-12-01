import { jsPDF } from "jspdf";
import { lineToText, type Resume } from "./resume";

const clean = (s: string) =>
  s
    .replace(/₹/g, "Rs. ")
    .replace(/[–—]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[•·●▪]/g, "-")
    // jsPDF standard fonts only support Latin-1
    .replace(/[^\x20-\x7e\u00a0-\u00ff]/g, "");

const MARGIN = 44;

function draw(doc: jsPDF, r: Resume, base: number): number {
  const W = doc.internal.pageSize.getWidth();
  const maxW = W - MARGIN * 2;
  let y = MARGIN;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(base + 9);
  doc.setTextColor(22, 21, 29);
  if (r.name) {
    doc.text(clean(r.name), W / 2, y + base + 4, { align: "center" });
    y += base + 12;
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(base - 1);
  doc.setTextColor(95, 90, 82);
  for (const c of r.contact) {
    const rows = doc.splitTextToSize(clean(c), maxW) as string[];
    for (const row of rows) {
      doc.text(row, W / 2, y + base, { align: "center" });
      y += base + 2.5;
    }
  }
  y += 4;

  for (const s of r.sections) {
    y += base * 0.7;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(base + 0.5);
    doc.setTextColor(22, 21, 29);
    doc.text(clean(s.title).toUpperCase(), MARGIN, y + base);
    y += base + 3;
    doc.setDrawColor(200, 195, 185);
    doc.setLineWidth(0.6);
    doc.line(MARGIN, y, W - MARGIN, y);
    y += 4;

    for (const l of s.lines) {
      const text = clean(lineToText(l));
      const header = !l.bullet && !l.tokens && ["experience", "projects", "education", "certifications"].includes(s.key) && text.length < 120;
      doc.setFont("helvetica", header ? "bold" : "normal");
      doc.setFontSize(base);
      doc.setTextColor(40, 38, 46);
      const indent = l.bullet ? 12 : 0;
      const rows = doc.splitTextToSize(text, maxW - indent) as string[];
      rows.forEach((row, i) => {
        if (l.bullet && i === 0) doc.text("-", MARGIN + 2, y + base);
        doc.text(row, MARGIN + indent, y + base);
        y += base + 2.6;
      });
      y += 1.2;
    }
  }
  return y;
}

/** One page resume. The font shrinks a little until everything fits. */
export function buildResumePdf(resume: Resume): jsPDF {
  const probe = new jsPDF({ unit: "pt", format: "a4" });
  const H = probe.internal.pageSize.getHeight();
  let size = 10.5;
  while (size > 7.5) {
    const test = new jsPDF({ unit: "pt", format: "a4" });
    if (draw(test, resume, size) <= H - MARGIN) break;
    size -= 0.25;
  }
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  doc.setProperties({ title: `${resume.name || "Resume"} - Resume`, creator: "RiseCrew" });
  draw(doc, resume, size);
  return doc;
}

export const resumeFileName = (r: Resume, ext: "pdf" | "docx") => `${(r.name || "resume").trim().replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "resume"}-Resume.${ext}`;
