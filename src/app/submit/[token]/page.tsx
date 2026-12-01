"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, FileUp } from "lucide-react";
import { btn } from "@/components/app/btn";
import { Input } from "@/components/ui/input";
import { fetchPublicTest, isLiveApi, submitPublicTest } from "@/lib/api";
import { assignmentByToken, submitWork } from "@/lib/hire/closing";
import { deadlineLabel } from "@/lib/hire/letters";
import { useHire, useHydrated } from "@/hooks/use-hire";
import { readResumeFile } from "@/lib/student/parse-file";

type Remote = {
  name?: string;
  role?: string;
  deadlineLabel?: string;
  task?: { title?: string; goal?: string; steps?: string[]; deliverable?: string };
  company?: { name?: string; address?: string; hrName?: string };
  status?: string;
};

export default function SubmitPage() {
  const { token } = useParams<{ token: string }>();
  const ready = useHydrated();
  const hire = useHire();
  const local = token ? assignmentByToken(token, hire) : undefined;
  const [remote, setRemote] = useState<Remote | null>(null);
  const [missing, setMissing] = useState(false);
  const [repo, setRepo] = useState("");
  const [fileName, setFileName] = useState("");
  const [docText, setDocText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token || !isLiveApi()) return;
    fetchPublicTest(token)
      .then((row) => setRemote(row as Remote))
      .catch(() => setMissing(true));
  }, [token]);

  if (!ready || (isLiveApi() && !local && !remote && !missing)) return <main className="mx-auto max-w-xl px-4 py-16 text-[14px] text-subtle">Loading the task…</main>;
  if (!local && !remote) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <h1 className="text-[28px] font-semibold tracking-tight text-ink">This link is not valid</h1>
        <p className="mt-2 text-[14px] text-subtle">Ask the hiring team to send the work test again.</p>
      </main>
    );
  }

  const company = remote?.company?.name || hire.company.name;
  const role = remote?.role || local?.role || "the role";
  const name = remote?.name || local?.name || "";
  const deadline = remote?.deadlineLabel || (local ? deadlineLabel(local.deadlineAt) : "");
  const taskTitle = remote?.task?.title || local?.taskTitle || "Work test";
  const steps = remote?.task?.steps;
  const already = local?.status === "submitted" || local?.status === "reviewed" || remote?.status === "submitted" || remote?.status === "reviewed" || done;

  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-subtle">{company}</p>
      <h1 className="mt-2 text-[32px] font-semibold tracking-[-0.04em] text-ink">{taskTitle}</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
        {name ? `${name}, this ` : "This "}is the work test for {role}. Deadline: {deadline}.
      </p>
      {remote?.task?.goal && <p className="mt-4 text-[14px] text-ink-2">{remote.task.goal}</p>}
      {steps && steps.length > 0 && (
        <ol className="mt-4 space-y-2">
          {steps.map((step, i) => (
            <li key={step} className="flex gap-3 text-[13.5px] text-ink-2">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white font-mono text-[11px] shadow-soft">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      )}
      {!steps && local?.taskBody && (
        <pre className="mt-4 whitespace-pre-wrap font-sans text-[13.5px] leading-relaxed text-ink-2">
          {local.taskBody.replace(new RegExp(`^${taskTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*`), "").trim()}
        </pre>
      )}

      {already ? (
        <div className="mt-8 rounded-3xl border border-line bg-white p-6 shadow-soft" data-testid="submit-done">
          <p className="flex items-center gap-2 text-[16px] font-semibold text-ink">
            <Check className="size-4 text-ok" /> Submitted
          </p>
          <p className="mt-2 text-[13.5px] text-subtle">The hiring team has your GitHub link and write-up. You can close this page.</p>
        </div>
      ) : (
        <form
          className="mt-8 space-y-4 rounded-3xl border border-line bg-white p-6 shadow-soft"
          data-testid="submit-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            if (!repo.trim()) {
              setError("Add the GitHub repository link.");
              return;
            }
            if (!docText.trim()) {
              setError("Upload a PDF or Word write-up.");
              return;
            }
            setBusy(true);
            try {
              const body = { repoUrl: repo.trim(), docName: fileName, docText };
              if (local) submitWork(token, body);
              else await submitPublicTest(token, body);
              setDone(true);
            } catch {
              setError("Could not submit. Check the link and try again.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="block text-[12.5px] font-medium text-subtle">
            GitHub repository
            <Input value={repo} onChange={(e) => setRepo(e.target.value)} required placeholder="https://github.com/you/project" className="mt-1 h-10 rounded-xl" />
          </label>
          <label className="block text-[12.5px] font-medium text-subtle">
            Write-up (PDF or Word)
            <span className="mt-1 flex items-center gap-2 rounded-xl border border-dashed border-line px-3 py-3 text-[13px] text-ink-2">
              <FileUp className="size-4" />
              <input
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={async (ev) => {
                  const file = ev.target.files?.[0];
                  if (!file) return;
                  setError("");
                  try {
                    const text = await readResumeFile(file, { minChars: 8 });
                    setFileName(file.name);
                    setDocText(text);
                  } catch (err) {
                    setDocText("");
                    setFileName("");
                    setError(err instanceof Error ? err.message : "Could not read that file.");
                  }
                }}
              />
            </span>
            {fileName && <span className="mt-1 block text-[12px] text-ink">Read {fileName}</span>}
          </label>
          {error && <p className="text-[13px] text-bad">{error}</p>}
          <button type="submit" className={btn.primary} disabled={busy}>
            {busy ? "Sending…" : "Submit work"}
          </button>
          <p className="text-[12px] text-subtle">
            This page is only for the candidate. <Link href="/app" className="underline">Hiring home</Link> is separate.
          </p>
        </form>
      )}
    </main>
  );
}
