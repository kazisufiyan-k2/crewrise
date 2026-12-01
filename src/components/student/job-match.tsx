"use client";

import { useState } from "react";
import { btn } from "@/components/app/btn";
import { isLiveApi, matchResume } from "@/lib/api";
import { analyze } from "@/lib/student/analyze";
import { parseResume } from "@/lib/student/resume";

export function JobMatch({ resumeText }: { resumeText: string }) {
  const [jd, setJd] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ match: number; missing: string[]; suggestions: string[] } | null>(null);

  const check = async () => {
    setError("");
    setBusy(true);
    try {
      if (isLiveApi()) {
        const remote = await matchResume(resumeText, jd);
        const missing = remote.results.filter((r) => r.status === "missing").map((r) => r.name);
        const suggestions = remote.results.filter((r) => r.status !== "matched").map((r) => r.reason).slice(0, 4);
        setResult({ match: remote.match, missing, suggestions });
      } else {
        const local = analyze(parseResume(resumeText), jd);
        setResult({
          match: local.match,
          missing: local.missing.map((r) => r.skill.name),
          suggestions: local.missing.slice(0, 4).map((r) => r.reason),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check that job.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2 border-t border-line pt-3">
      <p className="text-[13px] font-medium text-ink">Check against a job description</p>
      <textarea
        value={jd}
        onChange={(e) => setJd(e.target.value)}
        rows={4}
        placeholder="Paste the job description"
        className="w-full rounded-lg border border-line bg-white px-3 py-2 text-[13px] outline-none transition hover:border-ink/25 focus:border-brand focus:ring-4 focus:ring-brand/10"
      />
      <button type="button" className={btn.secondary} disabled={busy || jd.trim().length < 20 || resumeText.trim().length < 20} onClick={() => void check()}>
        {busy ? "Checking" : "Check match"}
      </button>
      {error && <p className="text-[12.5px] text-bad">{error}</p>}
      {result && (
        <div className="text-[13px]">
          <p className="font-semibold text-ink">{result.match}% match</p>
          {result.missing.length > 0 && <p className="mt-1 text-subtle">Missing: {result.missing.join(", ")}</p>}
          {result.suggestions.length > 0 && (
            <ul className="mt-1 list-disc pl-4 text-[12.5px] text-ink-2">
              {result.suggestions.map((line) => <li key={line}>{line}</li>)}
            </ul>
          )}
          {result.missing.length === 0 && <p className="mt-1 text-subtle">No missing keywords from this description.</p>}
        </div>
      )}
    </div>
  );
}
