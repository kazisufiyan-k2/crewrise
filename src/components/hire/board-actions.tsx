"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { btn } from "@/components/app/btn";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { assignmentFor, captainSummary, markRound, runReview, scheduleRound } from "@/lib/hire/closing";
import { openOffer } from "@/lib/hire/store";
import { portfolioOf, waLink } from "@/lib/hire/portfolio";
import { columnOf } from "@/lib/hire/stages";
import { useHire } from "@/hooks/use-hire";
import type { Candidate } from "@/lib/types";

export function BoardActions({ c }: { c: Candidate }) {
  const router = useRouter();
  const s = useHire();
  const stage = columnOf(s.board[c.id]?.stage ?? c.stage);
  const assignment = assignmentFor(c.id, s);
  const rounds = s.rounds[c.id] ?? [];
  const tech = rounds.find((r) => r.kind === "technical");
  const hr = rounds.find((r) => r.kind === "hr");
  const contact = portfolioOf(c, s.contacts[c.id]);
  const [kind, setKind] = useState<"technical" | "hr" | null>(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [meet, setMeet] = useState("https://meet.google.com/");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const link = assignment ? `${typeof window !== "undefined" ? window.location.origin : ""}/submit/${assignment.token}` : "";
  const summary = captainSummary(c.id, s);

  const schedule = async (which: "technical" | "hr") => {
    if (!date || !time || !meet.trim()) {
      toast.error("Add a date, time and Meet link");
      return;
    }
    setBusy(true);
    try {
      await scheduleRound({ candidateId: c.id, kind: which, date, time, meet: meet.trim(), email: contact.email });
      setKind(null);
      toast.success(which === "technical" ? "Technical round scheduled" : "HR round scheduled");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-5 space-y-3" data-testid="board-actions">
      {assignment?.status === "sent" && (
        <p className="rounded-xl bg-cream px-3 py-2 text-[12.5px] text-ink-2">
          Submit link: <span className="font-mono text-[11.5px]">{link.replace("https://", "").replace("http://", "")}</span>
        </p>
      )}
      {stage === "submitted" && (
        <button
          type="button"
          className={`${btn.primary} w-full`}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await runReview(c.id);
              toast.success("Proof finished the review");
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Proof is reading the repo…" : "Run AI review"}
        </button>
      )}
      {(stage === "ai-reviewed" || stage === "technical" || stage === "hr") && (
        <div className="flex flex-wrap gap-2">
          {stage !== "hr" && (
            <button type="button" className={btn.secondary} onClick={() => setKind("technical")} data-testid="schedule-round">
              Schedule technical
            </button>
          )}
          <button type="button" className={btn.secondary} onClick={() => setKind("hr")}>
            Schedule HR
          </button>
        </div>
      )}
      {kind && (
        <div className="space-y-2 rounded-2xl border border-line p-3">
          <p className="text-[12.5px] font-semibold text-ink">{kind === "technical" ? "Technical round" : "HR round"}</p>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" className="h-9 rounded-xl" />
          <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time" className="h-9 rounded-xl" />
          <Input value={meet} onChange={(e) => setMeet(e.target.value)} aria-label="Meet link" className="h-9 rounded-xl" />
          <button type="button" className={`${btn.primary} w-full`} disabled={busy} onClick={() => schedule(kind)}>
            Email the candidate
          </button>
        </div>
      )}
      {tech && !tech.result && stage === "technical" && (
        <RoundResult
          label="Technical round"
          note={note}
          setNote={setNote}
          onPass={() => {
            void markRound(c.id, "technical", "pass", note);
            setNote("");
          }}
          onFail={() => {
            void markRound(c.id, "technical", "fail", note);
            setNote("");
          }}
        />
      )}
      {hr && !hr.result && (stage === "hr" || stage === "technical") && (
        <RoundResult
          label="HR round"
          note={note}
          setNote={setNote}
          onPass={() => {
            void markRound(c.id, "hr", "pass", note);
            setNote("");
          }}
          onFail={() => {
            void markRound(c.id, "hr", "fail", note);
            setNote("");
          }}
        />
      )}
      {(hr?.result === "pass" || stage === "offer") && (
        <div className="rounded-2xl bg-cream/80 p-3" data-testid="captain-summary">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-subtle">Captain</p>
          <p className="mt-1 text-[13px] leading-snug text-ink-2">{summary.text}</p>
          <p className="mt-1 text-[12px] text-subtle">
            Rank {summary.rank} of {summary.total} · score {summary.score}% · {summary.recommendation}
          </p>
          <button
            type="button"
            className={`${btn.secondary} ${btn.sm} mt-2`}
            onClick={() => {
              const run = s.runs.find((r) => r.candidates.some((x) => x.id === c.id) || r.test.recipients.some((x) => x.id === c.id) || r.offer?.candidateId === c.id);
              if (!run) return;
              openOffer(run.id, c.id);
              router.push(`/app/offer?run=${run.id}`);
            }}
          >
            Open the offer
          </button>
        </div>
      )}
      {contact.whatsapp && assignment && (
        <a className={`${btn.ghost} ${btn.sm}`} href={waLink(contact.whatsapp, `Hi ${c.name.split(" ")[0]}, your work test link: ${link}`)} target="_blank" rel="noopener noreferrer">
          WhatsApp reminder
        </a>
      )}
      {assignment?.review && (
        <div className="rounded-2xl border border-line p-3 text-[12.5px] text-ink-2">
          <p className="font-semibold text-ink">Proof · {assignment.review.score}%</p>
          <p className="mt-1">{assignment.review.summary}</p>
          <p className="mt-2 font-medium text-ink">Right</p>
          <ul className="list-disc pl-4">{assignment.review.right.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="mt-2 font-medium text-ink">Missing</p>
          <ul className="list-disc pl-4">{assignment.review.missing.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="mt-2 font-medium text-ink">Code</p>
          <ul className="list-disc pl-4">{assignment.review.issues.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="mt-2 font-medium text-ink">10 interview questions</p>
          <ol className="list-decimal space-y-1 pl-4">
            {assignment.review.questions.map((q) => (
              <li key={q.q}>
                {q.q}
                <span className="block text-[11.5px] text-subtle">Why we ask this. {q.why}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

function RoundResult({
  label,
  note,
  setNote,
  onPass,
  onFail,
}: {
  label: string;
  note: string;
  setNote: (v: string) => void;
  onPass: () => void;
  onFail: () => void;
}) {
  return (
    <div className="space-y-2 rounded-2xl border border-line p-3">
      <p className="text-[12.5px] font-semibold text-ink">Mark {label}</p>
      <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for Captain's summary" className="min-h-16 rounded-xl" />
      <div className="flex gap-2">
        <button type="button" className={btn.primary} onClick={onPass}>
          Pass
        </button>
        <button type="button" className={btn.danger} onClick={onFail}>
          Fail
        </button>
      </div>
    </div>
  );
}
