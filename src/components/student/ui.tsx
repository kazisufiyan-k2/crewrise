"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, BookOpen, CheckCircle2, Circle, Plus, Sparkles, Trash2 } from "lucide-react";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { AgentPill } from "@/components/crew/agent-pill";
import { cn } from "@/lib/utils";

export const studentCard = "rounded-xl border border-line bg-white shadow-soft";

/* ---------- Profile strength (Naukri-style meter) ---------- */

export function ProfileChecklist({
  score,
  items,
  hrefBase = "",
  compact = false,
}: {
  score: number;
  items: { label: string; done: boolean; section?: string }[];
  hrefBase?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const todo = items.filter((item) => !item.done);
  const complete = todo.length === 0;
  const visible = open ? todo : todo.slice(0, compact ? 3 : 4);
  const level = score >= 100 ? "All-star" : score >= 80 ? "Strong" : score >= 50 ? "Intermediate" : "Beginner";

  return (
    <section className={cn(studentCard, "flex flex-col p-5")} data-testid="profile-strength">
      <div className="flex items-center gap-4">
        <StrengthRing score={score} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-subtle">Profile strength</p>
          <p className="mt-0.5 text-[17px] font-semibold text-ink">{complete ? "Your profile is complete" : level}</p>
          <p className="mt-0.5 text-[13px] text-subtle">
            {complete ? "Recruiters see your full profile. Keep it fresh after every project." : `${todo.length} ${todo.length === 1 ? "step" : "steps"} to an all-star profile`}
          </p>
        </div>
      </div>
      {complete ? (
        <div className="mt-4 flex flex-1 flex-col justify-end gap-3">
          <p className="flex items-center gap-2 rounded-lg bg-rise-soft px-3 py-2 text-[13px] font-medium text-[#13865c]">
            <BadgeCheck className="size-4" /> Complete profiles get up to 3x more recruiter views.
          </p>
          <Link href="/student#roles" className={cn(ctaClass, "self-start")}>Find matching jobs <ArrowRight className="size-4" /></Link>
        </div>
      ) : (
        <>
          <ul className="mt-4 space-y-1">
            {visible.map((item) => (
              <li key={item.label}>
                <a
                  href={`${hrefBase}#${item.section || "profile-basics"}`}
                  className="group flex items-center gap-2.5 rounded-lg px-2 py-2 transition hover:bg-rise-soft/60"
                >
                  <Circle className="size-4 shrink-0 text-subtle/60" />
                  <span className="min-w-0 flex-1 text-[13.5px] text-ink">{item.label}</span>
                  <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#13865c] opacity-80 group-hover:opacity-100">
                    <Plus className="size-3.5" /> Add
                  </span>
                </a>
              </li>
            ))}
          </ul>
          {todo.length > visible.length || open ? (
            <button type="button" className="mt-1 self-start px-2 text-[12.5px] font-medium text-subtle hover:text-ink" onClick={() => setOpen((v) => !v)}>
              {open ? "Show less" : `Show ${todo.length - visible.length} more`}
            </button>
          ) : null}
          {items.some((i) => i.done) && (
            <div className="mt-auto pt-3">
              <p className="flex items-center gap-1.5 px-2 text-[12px] text-subtle">
                <CheckCircle2 className="size-3.5 text-rise" /> {items.filter((i) => i.done).length} of {items.length} done
              </p>
              {todo.length <= 3 && (
                <ul className="mt-2 flex flex-wrap gap-1.5 px-2">
                  {items.filter((i) => i.done).slice(0, 8).map((i) => (
                    <li key={i.label} className="inline-flex h-6 items-center gap-1 rounded-full bg-rise-soft/70 px-2 text-[11px] font-medium text-[#13865c]">
                      <CheckCircle2 className="size-3" /> {i.label.replace(/^(Add|Write|Upload|Turn on)\s+(a |an |your |at least 3 )?/i, "").replace(/^./, (c) => c.toUpperCase())}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export const ctaClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-rise px-4 text-[13.5px] font-semibold text-white shadow-[0_6px_14px_-6px_rgba(34,176,125,0.7)] transition hover:bg-[#1c9a6c] active:translate-y-px disabled:pointer-events-none disabled:opacity-50";

/* ---------- Rise suggestions: skill gaps tied to real roles ---------- */

export interface SkillGap {
  skill: string;
  roles: string[];
  links: { title: string; url: string }[];
  /** Best single-role uplift if this skill is added: [role, from %, to %]. */
  lift?: [string, number, number];
}

type GapRole = { title: string; match: number; skills?: { name: string; have: boolean }[]; missing: { skill: string; links: { title: string; url: string }[] }[] };

/** Build skill-gap tips from the role list: which missing skill raises the closest roles the most. */
export function skillGaps(list: GapRole[], max = 3): SkillGap[] {
  const near = gapsFrom(list.filter((r) => r.match > 0), max);
  if (near.length >= 2) return near;
  const seen = new Set(near.map((g) => g.skill.toLowerCase()));
  return [...near, ...gapsFrom(list, max).filter((g) => !seen.has(g.skill.toLowerCase()))].slice(0, max);
}

function gapsFrom(pool: GapRole[], max: number): SkillGap[] {
  const map = new Map<string, SkillGap>();
  for (const role of pool) {
    const total = role.skills?.length || 0;
    const have = role.skills?.filter((s) => s.have).length || 0;
    for (const m of role.missing) {
      const key = m.skill.toLowerCase();
      const row = map.get(key) || { skill: m.skill, roles: [], links: m.links };
      if (!row.roles.includes(role.title)) row.roles.push(role.title);
      if (total) {
        const to = Math.round((100 * (have + 1)) / total);
        if (!row.lift || to - role.match > row.lift[2] - row.lift[1]) row.lift = [role.title, role.match, to];
      }
      map.set(key, row);
    }
  }
  return [...map.values()]
    .sort((a, b) => b.roles.length - a.roles.length || (b.lift ? b.lift[2] - b.lift[1] : 0) - (a.lift ? a.lift[2] - a.lift[1] : 0))
    .slice(0, max);
}

export function RiseSuggests({
  gaps,
  onAdd,
  have = [],
}: {
  gaps: SkillGap[];
  onAdd?: (skill: string) => void;
  have?: string[];
}) {
  return (
    <section className={cn(studentCard, "flex flex-col")} data-testid="rise-suggests">
      <header className="flex items-center gap-2.5 border-b border-line px-5 py-3.5">
        <AgentAvatar agent="rise" size="sm" />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold leading-tight text-ink">Skills to unlock more roles</p>
          <p className="text-[12.5px] text-subtle">Rise compares your skills with open roles</p>
        </div>
      </header>
      {gaps.length === 0 ? (
        <div className="flex flex-1 items-center gap-2 px-5 py-6 text-[13.5px] text-subtle">
          <Sparkles className="size-4 text-rise" /> Your skills cover every open role. Nice work.
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {gaps.map((gap) => {
            const added = have.some((h) => h.toLowerCase() === gap.skill.toLowerCase());
            return (
              <li key={gap.skill} className="flex items-start gap-3 px-5 py-3.5">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-rise-soft text-[#13865c]">
                  <BookOpen className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold text-ink">Learn {gap.skill}</p>
                  <p className="mt-0.5 text-[12.5px] text-subtle">
                    {gap.lift ? (
                      <>
                        {gap.lift[0]} match <b className="font-semibold text-ink-2">{gap.lift[1]}%</b> → <b className="font-semibold text-[#13865c]">{gap.lift[2]}%</b>
                        {gap.roles.length > 1 ? ` · helps ${gap.roles.length} roles` : ""}
                      </>
                    ) : (
                      `Needed for ${gap.roles.slice(0, 3).join(", ")}`
                    )}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {gap.links.slice(0, 1).map((l) => (
                      <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="inline-flex h-7 items-center gap-1 rounded-full border border-line px-2.5 text-[12px] font-medium text-ink transition hover:border-rise/40 hover:text-[#13865c]">
                        Free course: {l.title}
                      </a>
                    ))}
                    {onAdd && (
                      <button
                        type="button"
                        disabled={added}
                        onClick={() => onAdd(gap.skill)}
                        className="inline-flex h-7 items-center gap-1 rounded-full bg-rise-soft px-2.5 text-[12px] font-semibold text-[#13865c] transition hover:bg-rise/20 disabled:opacity-60"
                      >
                        {added ? <><CheckCircle2 className="size-3.5" /> Added</> : <><Plus className="size-3.5" /> I know this</>}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* ---------- Form pieces ---------- */

export function Field({
  label,
  children,
  optional,
  error,
  hint,
  className,
}: {
  label: string;
  children: React.ReactNode;
  optional?: boolean;
  error?: string;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="text-[12.5px] font-medium text-ink-2">
        {label}
        {optional && <span className="ml-1 font-normal text-brand/80">(optional)</span>}
      </span>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <span role="alert" className="mt-1 block text-[11.5px] font-medium text-bad">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-[11.5px] text-subtle">{hint}</span>
      ) : null}
    </label>
  );
}

export const fieldClass =
  "h-9 w-full rounded-xl border border-line bg-white px-3 text-[13.5px] text-ink outline-none transition placeholder:text-subtle/70 hover:border-ink/25 focus:border-rise focus:ring-4 focus:ring-rise/15";

export const textareaClass =
  "min-h-[76px] w-full rounded-xl border border-line bg-white px-3 py-2 text-[13.5px] leading-relaxed text-ink outline-none transition placeholder:text-subtle/70 hover:border-ink/25 focus:border-rise focus:ring-4 focus:ring-rise/15";

export const fieldError = "border-bad/70 bg-bad/[0.03] hover:border-bad focus:border-bad focus:ring-bad/10";

/** One repeatable entry (internship, project, certification) as its own card with a remove action. */
export function EntryCard({ title, index, onRemove, children }: { title: string; index: number; onRemove: () => void; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-cream-2/40 p-4" data-testid="entry-card">
      <p className="mb-3 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-subtle">{title} {index + 1}</p>
      {children}
      <div className="mt-3 flex border-t border-line/80 pt-3">
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-bad/20 bg-white px-3 text-[12.5px] font-medium text-bad transition hover:border-bad/40 hover:bg-bad/5"
        >
          <Trash2 className="size-3.5" /> Remove
        </button>
      </div>
    </div>
  );
}

export function AddButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-rise/50 bg-rise-soft/40 text-[13px] font-semibold text-[#13865c] transition hover:border-rise hover:bg-rise-soft"
    >
      <Plus className="size-4" /> {children}
    </button>
  );
}

export function StrengthRing({ score, size = "md" }: { score: number; size?: "md" | "lg" }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score));
  const dash = (pct / 100) * c;
  const tone = pct >= 80 ? "text-rise" : pct >= 50 ? "text-warn" : "text-bad";
  return (
    <span className={cn("relative grid shrink-0 place-items-center", size === "lg" ? "size-16" : "size-12")}>
      <svg viewBox="0 0 44 44" className={cn("-rotate-90", size === "lg" ? "size-16" : "size-12")}>
        <circle cx="22" cy="22" r={r} fill="none" stroke="currentColor" strokeWidth="3.5" className="text-ink/[0.07]" />
        <circle cx="22" cy="22" r={r} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" className={tone} strokeDasharray={`${dash} ${c}`} />
      </svg>
      <span className={cn("absolute font-semibold text-ink", size === "lg" ? "text-[15px]" : "text-[11px]")}>{pct}%</span>
    </span>
  );
}

/* ---------- Application status ---------- */

const STEPS = [
  { key: "applied", label: "Applied" },
  { key: "task", label: "Task" },
  { key: "review", label: "Review" },
  { key: "technical", label: "Technical" },
  { key: "hr", label: "HR" },
  { key: "offer", label: "Offer" },
  { key: "joined", label: "Joined" },
];

export const STEP_LABELS = STEPS.map((s) => s.label);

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

export const STATUS_INFO: Record<string, { label: string; tone: "gray" | "brand" | "amber" | "green" | "red" | "rise"; next: string }> = {
  applied: { label: "Applied · Under review", tone: "gray", next: "The hiring team is reviewing your profile. Most teams reply within 5 working days." },
  shortlisted: { label: "Shortlisted", tone: "rise", next: "You made the shortlist. Watch for a work task in your notifications." },
  sourced: { label: "Shortlisted", tone: "rise", next: "You made the shortlist. Watch for a work task in your notifications." },
  test_sent: { label: "Task pending", tone: "amber", next: "Finish the work task before the deadline. Proof reviews it as soon as you submit." },
  under_review: { label: "Task in review", tone: "rise", next: "Your task is with the team. You will hear back after the review." },
  technical: { label: "Technical round", tone: "rise", next: "Prepare to walk through your task and one project from your profile." },
  hr: { label: "HR round", tone: "rise", next: "A short call on notice period, salary and start date." },
  offer: { label: "Offer received", tone: "green", next: "Read the offer letter and accept or decline it below." },
  joined: { label: "Hired", tone: "green", next: "Congratulations. Your profile is now marked as hired." },
  rejected: { label: "Not selected", tone: "red", next: "This one did not work out. Your other applications are not affected." },
  withdrawn: { label: "Withdrawn", tone: "gray", next: "You withdrew this application." },
};

export function statusInfo(status: string) {
  return STATUS_INFO[status] || { label: status.replaceAll("_", " "), tone: "gray" as const, next: "" };
}

export function ist(at?: string) {
  if (!at) return "";
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function istDay(at?: string) {
  if (!at) return "";
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
}

export function timeAgo(at?: string) {
  if (!at) return "";
  const t = Date.parse(at);
  if (Number.isNaN(t)) return "";
  const mins = Math.round((Date.now() - t) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return istDay(at);
}

export function Stepper({ status, dates }: { status: string; dates: Record<number, string> }) {
  const closed = status === "rejected" || status === "withdrawn";
  const reached = Math.max(...Object.keys(dates).map(Number), 0);
  const current = closed ? reached : stepIndex(status);
  return (
    <ol className="flex gap-1 overflow-x-auto pb-1" data-testid="stepper">
      {STEPS.map((step, i) => {
        const done = i < current || status === "joined";
        const on = i === current && status !== "joined";
        return (
          <li key={step.key} className="min-w-[68px] flex-1">
            <div className={cn("h-1.5 rounded-full", done ? "bg-rise" : on ? (closed ? "bg-bad/60" : "bg-rise/60") : "bg-ink/[0.08]")} />
            <p className={cn("mt-1.5 text-[11.5px] font-medium", on ? "text-ink" : done ? "text-ink-2" : "text-subtle")}>{step.label}</p>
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

/** Company initials logo, colour picked from the name so it stays stable. */
export function CompanyLogo({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const initials = name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "CO";
  const hues = ["bg-rise-soft text-[#13865c]", "bg-brand-soft text-brand", "bg-proof-soft text-[#c25f08]", "bg-scout-soft text-scout", "bg-captain-soft text-captain"];
  const pick = hues[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % hues.length];
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-xl font-semibold", pick, size === "sm" ? "size-9 text-[12px]" : "size-11 text-[13.5px]")}>{initials}</span>
  );
}
