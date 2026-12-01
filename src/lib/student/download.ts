import type { Resume } from "./resume";

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Make a PDF or Word file from a resume and download it. Same Resume as the on-site preview. */
export async function downloadResume(r: Resume, kind: "pdf" | "docx") {
  const { resumeFileName, buildResumePdf } = await import("./export-pdf");
  if (kind === "pdf") saveBlob(buildResumePdf(r).output("blob"), resumeFileName(r, "pdf"));
  else {
    const { buildResumeDocx } = await import("./export-docx");
    saveBlob(await buildResumeDocx(r), resumeFileName(r, "docx"));
  }
}
