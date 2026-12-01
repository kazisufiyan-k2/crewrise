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

const HEAD_KEYS = ["experience", "projects", "education"];

/** Draw the resume. With `paginate`, rows that would cross the bottom margin go to a new page. */
function draw(doc: jsPDF, r: Resume, base: number, paginate: boolean): number {
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const maxW = W - MARGIN * 2;
  let y = MARGIN;
  const room = (h: number) => {
    if (paginate && y + h > H - MARGIN) {
      doc.addPage();
      y = MARGIN;
    }
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(base + 9);
  doc.setTextColor(22, 21, 29);
  if (r.name) {
    doc.text(clean(r.name), W / 2, y + base + 4, { align: "center" });
    y += base + 12;
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(base - 0.5);
  doc.setTextColor(80, 76, 70);
  for (const c of r.contact) {
    const rows = doc.splitTextToSize(clean(c), maxW) as string[];
    for (const row of rows) {
      doc.text(row, W / 2, y + base, { align: "center" });
      y += base + 2.5;
    }
  }
  y += 4;

  for (const s of r.sections) {
    // keep a heading with at least its first two rows
    room((base + 7) + (base + 2.6) * 2);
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
      const header = !l.bullet && !l.tokens && HEAD_KEYS.includes(s.key) && text.length < 140;
      doc.setFontSize(base);
      doc.setTextColor(40, 38, 46);
      const indent = l.bullet ? 12 : 0;
      if (header) y += 2;
      if (l.tokens && l.label) {
        doc.setFont("helvetica", "bold");
        const lab = `${clean(l.label)}: `;
        const lw = doc.getTextWidth(lab);
        doc.setFont("helvetica", "normal");
        const rows = doc.splitTextToSize(clean(l.tokens.map((t) => t.text).join(", ")), maxW - lw) as string[];
        rows.forEach((row, i) => {
          room(base + 2.6);
          if (i === 0) {
            doc.setFont("helvetica", "bold");
            doc.text(lab, MARGIN, y + base);
            doc.setFont("helvetica", "normal");
          }
          doc.text(row, MARGIN + lw, y + base);
          y += base + 2.6;
        });
        y += 1.2;
        continue;
      }
      doc.setFont("helvetica", header ? "bold" : "normal");
      const rows = doc.splitTextToSize(text, maxW - indent) as string[];
      rows.forEach((row, i) => {
        room(base + 2.6 + (header ? base + 2.6 : 0));
        if (l.bullet && i === 0) doc.text("-", MARGIN + 2, y + base);
        doc.text(row, MARGIN + indent, y + base);
        y += base + 2.6;
      });
      y += 1.2;
    }
  }
  return y;
}

/** ATS friendly single column resume. Shrinks a little to fit one page, else flows onto more pages. */
export function buildResumePdf(resume: Resume): jsPDF {
  const probe = new jsPDF({ unit: "pt", format: "a4" });
  const H = probe.internal.pageSize.getHeight();
  let size = 10.5;
  let fits = false;
  while (size >= 9) {
    const test = new jsPDF({ unit: "pt", format: "a4" });
    if (draw(test, resume, size, false) <= H - MARGIN) {
      fits = true;
      break;
    }
    size -= 0.25;
  }
  if (!fits) size = 10;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  doc.setProperties({ title: `${resume.name || "Resume"} - Resume`, creator: "RiseCrew" });
  draw(doc, resume, size, true);
  return doc;
}

export const resumeFileName = (r: Resume, ext: "pdf" | "docx") => `${(r.name || "resume").trim().replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "resume"}-Resume.${ext}`;
