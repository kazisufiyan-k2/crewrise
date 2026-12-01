import type { ProjectReview } from "../types";

export interface RepoSnap {
  readme: string;
  tree: string[];
  files: { path: string; text: string }[];
  error: string;
}

const STOP = new Set(["with", "this", "that", "from", "your", "have", "will", "into", "must", "good", "clear", "short", "notes", "work", "task", "role", "item"]);

function decodeB64(content: string): string {
  const bin = atob(content.replace(/\n/g, ""));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Public GitHub API from the browser. Failure becomes an offline review, not a dead end. */
export async function readPublicRepo(url: string): Promise<RepoSnap> {
  const match = url.match(/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/);
  if (!match) return { readme: "", tree: [], files: [], error: "That link is not a public GitHub repository URL." };
  const owner = match[1];
  const repo = match[2].replace(/\.git$/, "");
  const headers = { Accept: "application/vnd.github+json" };
  try {
    const readmeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, { headers });
    let readme = "";
    if (readmeRes.ok) {
      const body = (await readmeRes.json()) as { content?: string; encoding?: string };
      if (body.encoding === "base64" && body.content) readme = decodeB64(body.content).slice(0, 8000);
    }
    const treeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/trees/HEAD?recursive=1`, { headers });
    const treeJson = treeRes.ok ? ((await treeRes.json()) as { tree?: { type?: string; path?: string }[] }) : { tree: [] };
    const tree = (treeJson.tree ?? []).filter((t) => t.type === "blob" && t.path).map((t) => t.path as string).slice(0, 200);
    const pick = tree.find((p) => /(^|\/)(package\.json|requirements\.txt|main\.py|app\.py|index\.tsx|page\.tsx)$/.test(p));
    const files: { path: string; text: string }[] = [];
    if (pick) {
      const fileRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${pick}`, { headers });
      if (fileRes.ok) {
        const body = (await fileRes.json()) as { content?: string; encoding?: string };
        if (body.encoding === "base64" && body.content) files.push({ path: pick, text: decodeB64(body.content).slice(0, 4000) });
      }
    }
    const error = readme || files.length ? "" : "Proof could not open source files. Confirm the GitHub link is a public repo.";
    return { readme, tree, files, error };
  } catch {
    return { readme: "", tree: [], files: [], error: "The GitHub repository could not be read. Check that it is public." };
  }
}

export function reviewLocal(input: {
  taskTitle: string;
  rubric: string[];
  docText: string;
  repoUrl: string;
  repo: RepoSnap | null;
}): ProjectReview {
  const repo = input.repo ?? { readme: "", tree: [], files: [], error: input.repoUrl ? "" : "No GitHub link was submitted." };
  const fileBlob = repo.files.map((f) => `${f.path}\n${f.text.slice(0, 2500)}`).join("\n");
  const blob = [repo.readme, input.docText, fileBlob, repo.tree.join(" ")].join("\n").toLowerCase();
  const right: string[] = [];
  const missing: string[] = [];
  const rubric = input.rubric.filter(Boolean);
  if (rubric.length) {
    for (const item of rubric) {
      const words = item.toLowerCase().match(/[a-z]{4,}/g)?.filter((w) => !STOP.has(w)) ?? [];
      const hit = words.length ? words.some((w) => blob.includes(w)) : blob.length > 80;
      (hit ? right : missing).push(item);
    }
  } else if (blob.length > 80) right.push("The submission describes the work in enough detail to review");
  else missing.push("The submission does not describe the work");

  if (repo.readme.trim()) right.push("README explains how to read the project");
  else missing.push("No README in the repository");
  if (input.docText.trim().length > 40) right.push("A write-up was uploaded with the repo link");
  else missing.push("The write-up is missing or only a few words");

  const code = repo.files.map((f) => f.text).join("\n");
  const issues: string[] = [];
  if (/todo|fixme/i.test(code)) issues.push("Code still has TODO or FIXME markers");
  if (/except\s*(Exception)?\s*:\s*(pass|\.\.\.)/.test(code)) issues.push("A broad exception handler swallows errors");
  if (repo.tree.length && !repo.tree.some((p) => p.toLowerCase().includes("test"))) issues.push("No test file showed up in the repository tree");
  if (repo.error) issues.push(repo.error);
  else if (!repo.files.length && !repo.readme.trim()) issues.push("Proof could not open source files. Confirm the GitHub link is a public repo.");
  if (!issues.length) issues.push("No obvious code issues in the files Proof opened");

  let score = 58 + 7 * Math.min(right.length, 4) - 6 * Math.min(missing.length, 3) - 5 * Math.min(issues.filter((i) => !i.startsWith("No obvious")).length, 2);
  if (repo.error) score = Math.min(score, 64);
  score = Math.max(35, Math.min(96, score));

  const named = repo.tree[0]?.split("/").pop();
  const seeds: [string, string][] = [
    [`Walk me through ${input.taskTitle || "this project"} as if I am joining the team tomorrow.`, "Shows they can explain the work, not only the happy path."],
    ["What would you fix first if you had one more day?", "The write-up and the gaps above should drive a specific answer."],
    ["Which part of this was hardest, and how did you check it?", "Looks for a real debugging story tied to this repo."],
    ["How would a teammate run this from a clean machine?", "README and setup files should match what they say."],
    ["Where does this break if the input is empty or much larger?", "Checks they know the edges, not only the sample."],
    ["What did you leave out of the submission, and why?", "Honest scope is better than a claim the repo does not support."],
    ["Show me one function or section and why it is written that way.", "Ties the interview to code Proof actually opened."],
    ["How would you test this without a long manual click-through?", "Connects to whether tests exist in the tree."],
    ["What would you ask the hiring manager before calling this done?", "Shows judgment about the brief, not more features."],
    ["If this went to a real user next week, what is the first risk?", "Turns the code issues into a practical call."],
  ];
  if (named) seeds[6] = [`Open ${named} and explain the choice you are least sure about.`, "The question uses a file that is actually in the submission."];
  if (missing[0]) seeds[1] = [`The review still wants this: ${missing[0]}. How would you close that gap?`, "Asks about a gap Proof already flagged, so the answer can be checked."];

  return {
    score,
    right: right.slice(0, 6),
    missing: missing.slice(0, 6),
    issues: issues.slice(0, 6),
    questions: seeds.slice(0, 10).map(([q, why]) => ({ q, why })),
    summary: `Score ${score} on ${input.taskTitle || "the work test"}. ${right.length} points hold up, ${missing.length} are missing.`,
    source: "demo",
  };
}
