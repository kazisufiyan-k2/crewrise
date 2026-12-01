"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Briefcase, CalendarClock, CheckCircle2, Circle, ClipboardCheck, IndianRupee, MapPin, XCircle } from "lucide-react";
import { toast } from "sonner";
import { btn } from "@/components/app/btn";
import { Pill } from "@/components/common/status";
import { stepDates, useOpenings } from "@/components/student/application-card";
import { AgentNote, CompanyLogo, ctaClass, ist, statusInfo, Stepper } from "@/components/student/ui";
import { applications, decide, roles, signedIn, withdraw, type Application } from "@/lib/student-portal/client";
import { isLiveApi } from "@/lib/api";
import { getState } from "@/lib/hire/store";
import { COMPANY } from "@/lib/mock/company";
import { cn } from "@/lib/utils";

const CAN_WITHDRAW = new Set(["applied", "shortlisted", "sourced", "test_sent", "under_review", "technical", "hr"]);

export default function ApplicationDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [app, setApp] = useState<Application | null | undefined>(undefined);
  const [match, setMatch] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const openings = useOpenings();

  const load = useCallback(
    () => applications().then((rows) => setApp(rows.find((r) => r.id === id) ?? null)),
    [id],
  );

  useEffect(() => {
    if (!signedIn()) {
      router.replace("/student/login");
      return;
    }
    load().catch((err) => { setError(err.message); setApp(null); });
  }, [router, load]);

  useEffect(() => {
    if (!app) return;
    roles().then((list) => setMatch(list.find((r) => r.jobId === app.jobId)?.match ?? null)).catch(() => {});
  }, [app]);

  if (app === undefined) {
    return <div className="space-y-3"><div className="h-28 animate-pulse rounded-2xl bg-ink/[0.05]" /><div className="h-40 animate-pulse rounded-2xl bg-ink/[0.05]" /></div>;
  }
  if (app === null) {
    return (
      <div className="rounded-2xl border border-line bg-white px-6 py-10 text-center shadow-soft">
        <p className="text-[15px] font-semibold text-ink">Application not found</p>
        <p className="mt-1 text-[13px] text-subtle">{error || "It may have been removed when the demo reset."}</p>
        <Link href="/student/applications" className={`${btn.secondary} mt-4`}>Back to applications</Link>
      </div>
    );
  }

  const opening = openings[app.jobId];
  const info = statusInfo(app.status);
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const local = !isLiveApi() ? Object.values(getState().assignments).find((a) => a.candidateId === app.candidateId) : undefined;
  const token = app.submitToken || local?.token || "";
  const timeline = [...app.events].reverse();

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  };

  return (
    <div className="space-y-4" data-testid="application-detail">
      <Link href="/student/applications" className="inline-flex items-center gap-1 text-[13px] font-medium text-subtle hover:text-ink">
        <ArrowLeft className="size-4" /> All applications
      </Link>

      <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-start gap-4">
          <CompanyLogo name={COMPANY.name} />
          <div className="min-w-0 flex-1">
            <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-ink">{app.role}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] text-subtle">
              <span className="font-medium text-ink-2">{COMPANY.name}</span>
              {opening?.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{opening.location}</span>}
              {opening?.type && <span className="inline-flex items-center gap-1"><Briefcase className="size-3.5" />{opening.type}</span>}
              {opening?.salary && <span className="inline-flex items-center gap-1"><IndianRupee className="size-3.5" />{opening.salary.replace(/^₹/, "")}</span>}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <Pill tone={info.tone}>{info.label}</Pill>
            {match != null && <span className="text-[12px] text-subtle"><b className="font-semibold text-[#13865c]">{match}%</b> skill match</span>}
          </div>
        </div>
        <div className="mt-5">
          <Stepper status={app.status} dates={stepDates(app)} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <section className={cn("rounded-2xl border p-5", app.status === "rejected" ? "border-bad/20 bg-bad/[0.03]" : "border-rise/25 bg-rise-soft/50")}>
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-subtle">What happens next</p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink">{info.next}</p>
          </section>

          {app.status === "test_sent" && (
            <section className="rounded-2xl border border-line bg-white p-5 shadow-soft" data-testid="task-card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-proof-soft text-[#c25f08]"><ClipboardCheck className="size-5" /></span>
                  <div>
                    <p className="text-[14.5px] font-semibold text-ink">Work task for {app.role}</p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[12.5px] text-subtle">
                      <CalendarClock className="size-3.5" /> Due {app.deadlineAt ? ist(app.deadlineAt) : "as shown on the task"}
                    </p>
                  </div>
                </div>
                {token ? (
                  <a className={ctaClass} href={`${origin}/submit/${token}`}>Open task</a>
                ) : (
                  <span className="text-[12.5px] text-subtle">The task link was sent to your email.</span>
                )}
              </div>
            </section>
          )}

          {app.score != null && (
            <AgentNote agent="proof" title="Proof reviewed your task" text={`Score ${app.score}/100. ${app.review || ""}`} />
          )}

          {app.status === "offer" && app.letter && (
            <section className="rounded-2xl border border-line bg-white p-5 shadow-soft">
              <p className="text-[14.5px] font-semibold text-ink">Offer letter</p>
              <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-xl bg-cream-2/50 p-3 font-sans text-[13px] leading-relaxed text-ink-2">{app.letter}</pre>
              {!app.decision && (
                <div className="mt-3 flex gap-2">
                  <button type="button" className={ctaClass} disabled={busy} onClick={() => void run(() => decide(app.id, "accept"), "Offer accepted. Congratulations!")}>Accept offer</button>
                  <button type="button" className={btn.secondary} disabled={busy} onClick={() => void run(() => decide(app.id, "decline"), "Offer declined")}>Decline</button>
                </div>
              )}
            </section>
          )}
          {app.decision && <p className="text-[13px] text-subtle">You {app.decision === "accept" ? "accepted" : "declined"} this offer.</p>}

          {CAN_WITHDRAW.has(app.status) && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-4 shadow-soft">
              <p className="text-[13px] text-subtle">{confirm ? "Withdraw this application? The hiring team will be told and you cannot undo it." : "Not interested any more?"}</p>
              {confirm ? (
                <div className="flex gap-2">
                  <button type="button" className={btn.secondary} onClick={() => setConfirm(false)}>Keep it</button>
                  <button type="button" className={btn.danger} disabled={busy} onClick={() => void run(() => withdraw(app.id), "Application withdrawn")}>Yes, withdraw</button>
                </div>
              ) : (
                <button type="button" className={btn.danger} onClick={() => setConfirm(true)}>Withdraw application</button>
              )}
            </section>
          )}
        </div>

        <aside className="rounded-2xl border border-line bg-white p-5 shadow-soft">
          <p className="text-[14px] font-semibold text-ink">Activity</p>
          <ol className="mt-3 space-y-0">
            {timeline.map((ev, i) => {
              const bad = ev.status === "rejected" || ev.status === "withdrawn";
              const Icon = bad ? XCircle : i === 0 ? Circle : CheckCircle2;
              return (
                <li key={`${ev.status}-${ev.at}-${i}`} className="relative flex gap-3 pb-4 last:pb-0">
                  {i < timeline.length - 1 && <span className="absolute left-[7px] top-5 h-[calc(100%-12px)] w-px bg-line" />}
                  <Icon className={cn("relative mt-0.5 size-4 shrink-0", bad ? "text-bad" : i === 0 ? "fill-rise text-rise" : "text-rise")} />
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-ink">{ev.label}</p>
                    <p className="text-[11.5px] text-subtle">{ist(ev.at)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </div>
  );
}
