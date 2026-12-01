import { AgentAvatar } from "@/components/crew/agent-avatar";
import { AgentPill } from "@/components/crew/agent-pill";
import { cn } from "@/lib/utils";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[12.5px] font-medium text-ink-2">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

export const fieldClass =
  "h-9 w-full rounded-xl border border-line bg-white px-3 text-[13.5px] text-ink outline-none transition placeholder:text-subtle/70 hover:border-ink/25 focus:border-brand focus:ring-4 focus:ring-brand/10";

export function StrengthRing({ score }: { score: number }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const dash = (Math.max(0, Math.min(100, score)) / 100) * c;
  return (
    <span className="relative grid size-12 place-items-center">
      <svg viewBox="0 0 44 44" className="size-12 -rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" stroke="currentColor" strokeWidth="3" className="text-ink/10" />
        <circle cx="22" cy="22" r={r} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="text-ink" strokeDasharray={`${dash} ${c}`} />
      </svg>
      <span className="absolute text-[11px] font-semibold text-ink">{score}</span>
    </span>
  );
}

const STEPS = [
  { key: "applied", label: "Applied" },
  { key: "task", label: "Task" },
  { key: "review", label: "Review" },
  { key: "technical", label: "Technical" },
  { key: "hr", label: "HR" },
  { key: "offer", label: "Offer" },
  { key: "joined", label: "Joined" },
];

const STATUS_INDEX: Record<string, number> = {
  shortlisted: 0,
  applied: 0,
  sourced: 0,
  test_sent: 1,
  worktest: 1,
  under_review: 2,
  submitted: 2,
  verified: 2,
  "ai-reviewed": 2,
  technical: 3,
  interview: 3,
  hr: 4,
  offer: 5,
  joined: 6,
};

export function stepIndex(status: string) {
  return STATUS_INDEX[status] ?? 0;
}

export function ist(at?: string) {
  if (!at) return "";
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function Stepper({ status, dates }: { status: string; dates: Record<number, string> }) {
  const current = status === "rejected" ? Math.max(...Object.keys(dates).map(Number), 0) : stepIndex(status);
  return (
    <ol className="flex gap-1 overflow-x-auto pb-1">
      {STEPS.map((step, i) => {
        const done = i < current || status === "joined";
        const on = i === current && status !== "joined";
        return (
          <li key={step.key} className="min-w-[72px] flex-1">
            <div className={cn("h-1 rounded-full", done || on ? "bg-ink" : "bg-ink/10", on && "bg-brand")} />
            <p className={cn("mt-1.5 text-[11px] font-medium", on ? "text-ink" : "text-subtle")}>{step.label}</p>
            <p className="text-[10.5px] text-subtle">{dates[i] || ""}</p>
          </li>
        );
      })}
    </ol>
  );
}

export function AgentNote({ agent, title, text }: { agent: "proof" | "rise"; title: string; text: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-white px-3 py-2.5 shadow-soft">
      <AgentAvatar agent={agent} size="sm" />
      <div className="min-w-0">
        <AgentPill agent={agent} size="sm" pulse={false}>{title}</AgentPill>
        <p className="mt-1 text-[12.5px] leading-snug text-ink-2">{text}</p>
      </div>
    </div>
  );
}
