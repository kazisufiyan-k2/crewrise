/** Read a PDF or Word file in the browser and return plain text. Nothing is uploaded. */

export async function readResumeFile(file: File, opts?: { minChars?: number }): Promise<string> {
  const name = file.name.toLowerCase();
  if (file.size > 5 * 1024 * 1024) throw new Error("This file is bigger than 5 MB. Please use a smaller file.");
  if (name.endsWith(".pdf") || file.type === "application/pdf") return readPdf(file, opts?.minChars ?? 40);
  if (name.endsWith(".docx")) return readDocx(file);
  if (name.endsWith(".txt")) return file.text();
  if (name.endsWith(".doc")) throw new Error("Old .doc files are not supported. Save it as .docx or PDF, or paste the text.");
  throw new Error("Please upload a PDF or DOCX file, or paste your resume text.");
}

async function readDocx(file: File): Promise<string> {
  const mammoth = await import("mammoth");
  const arrayBuffer = await file.arrayBuffer();
  const { value } = await mammoth.extractRawText({ arrayBuffer });
  return value;
}

async function readPdf(file: File, minChars: number): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const out: string[] = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    type Item = { str: string; transform: number[] };
    const items = (content.items as Item[]).filter((i) => typeof i.str === "string");
    const rows: { y: number; parts: { x: number; s: string }[] }[] = [];
    for (const it of items) {
      const y = it.transform[5];
      const x = it.transform[4];
      let row = rows.find((r) => Math.abs(r.y - y) < 3);
      if (!row) {
        row = { y, parts: [] };
        rows.push(row);
      }
      row.parts.push({ x, s: it.str });
    }
    rows.sort((a, b) => b.y - a.y);
    for (const r of rows) {
      r.parts.sort((a, b) => a.x - b.x);
      out.push(r.parts.map((p) => p.s).join(" ").replace(/\s+/g, " ").trim());
    }
  }
  const text = out.filter(Boolean).join("\n");
  if (text.replace(/\s/g, "").length < minChars) {
    throw new Error(
      minChars < 40
        ? "This PDF has no readable text. Save it as a text PDF, or upload a Word file."
        : "This PDF has no readable text (it may be a scan). Please paste your resume text instead.",
    );
  }
  return text;
}
