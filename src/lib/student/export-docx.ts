import { AlignmentType, BorderStyle, Document, Packer, Paragraph, TextRun } from "docx";
import { lineToText, type Resume } from "./resume";

const FONT = "Calibri";

export async function buildResumeDocx(r: Resume): Promise<Blob> {
  const kids: Paragraph[] = [];
  if (r.name) {
    kids.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [new TextRun({ text: r.name, bold: true, size: 36, font: FONT })] }));
  }
  for (const c of r.contact) {
    kids.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 }, children: [new TextRun({ text: c, size: 19, color: "5f5a52", font: FONT })] }));
  }
  for (const s of r.sections) {
    kids.push(
      new Paragraph({
        spacing: { before: 220, after: 80 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "c8c3b9", space: 2 } },
        children: [new TextRun({ text: s.title.toUpperCase(), bold: true, size: 21, font: FONT })],
      }),
    );
    for (const l of s.lines) {
      const header = !l.bullet && !l.tokens && ["experience", "projects", "education", "certifications"].includes(s.key) && lineToText(l).length < 120;
      if (l.tokens) {
        const runs: TextRun[] = [];
        if (l.label) runs.push(new TextRun({ text: `${l.label}: `, bold: true, size: 21, font: FONT }));
        l.tokens.forEach((t, i) => runs.push(new TextRun({ text: t.text + (i < l.tokens!.length - 1 ? ", " : ""), size: 21, font: FONT })));
        kids.push(new Paragraph({ spacing: { after: 40 }, children: runs }));
      } else if (l.bullet) {
        kids.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 30 }, children: [new TextRun({ text: l.text, size: 21, font: FONT })] }));
      } else {
        kids.push(new Paragraph({ spacing: { before: header ? 80 : 0, after: 30 }, children: [new TextRun({ text: l.text, bold: header, size: 21, font: FONT })] }));
      }
    }
  }
  const doc = new Document({
    creator: "RiseCrew",
    title: `${r.name || "Resume"} - Resume`,
    sections: [{ properties: { page: { margin: { top: 720, bottom: 720, left: 900, right: 900 } } }, children: kids }],
  });
  return Packer.toBlob(doc);
}
