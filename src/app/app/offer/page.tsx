"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { BadgeCheck, CalendarDays, Copy, FileSignature, IndianRupee, MapPin, PartyPopper } from "lucide-react";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { PageHeader, Card, CardHeader, EmptyState } from "@/components/app/page-header";
import { btn } from "@/components/app/btn";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { AgentPill } from "@/components/crew/agent-pill";
import { PersonAvatar } from "@/components/common/person-avatar";
import { MatchPill } from "@/components/common/match-ring";
import { ReasonList } from "@/components/common/why-button";
import { Pill } from "@/components/common/status";
import { ConfirmAction } from "@/components/common/confirm-action";
import { FlowBar } from "@/components/hire/flow-bar";
import { useCurrentRun, useHydrated } from "@/hooks/use-hire";
import { approveOffer, candidateById, updateOffer } from "@/lib/hire/store";
import { columnOf } from "@/lib/hire/stages";
import { captainSummary, confirmJoined, sendOffer } from "@/lib/hire/closing";
import { offerLetter } from "@/lib/hire/letters";
import { useHire } from "@/hooks/use-hire";
import type { HireRun } from "@/lib/hire/types";

export default function OfferPage() {
  return (
    <Suspense fallback={null}>
      <Offer />
    </Suspense>
  );
}

function Offer() {
  const ready = useHydrated();
  const run = useCurrentRun();
  if (!ready) return <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-8"><Skeleton className="h-96 rounded-3xl" /></div>;
  if (!run || !run.offer) {
    return (
      <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-8">
        {run && <FlowBar run={run} className="mb-6" />}
        <PageHeader title="Offer" sub="Only you can make an offer. Captain drafts the letter after you approve." />
        <div className="mt-8">
          <EmptyState
            icon={<FileSignature className="size-5" />}
            title={run ? "Pick someone in Interview first" : "No hire in progress"}
            text={run ? "Move a candidate to Interview on the Hiring Board, then come back here." : "Start a hire on Home to reach this step."}
            action={
              <Link href={run ? `/app/board?run=${run.id}` : "/app"} className={btn.primary}>
                {run ? "Open Hiring Board" : "Start a new hire"}
              </Link>
            }
          />
        </div>
      </div>
    );
  }
  return <OfferFlow run={run} />;
}

function OfferFlow({ run }: { run: HireRun }) {
  const [confirm, setConfirm] = useState(false);
  const offer = run.offer!;
  const c = candidateById(offer.candidateId)!;
  const rec = run.test.recipients.find((r) => r.id === c.id);
  const v = run.verify[c.id];
  const editable = run.phase === "offer-review";
  const hire = useHire();
  const summary = captainSummary(offer.candidateId);
  const company = hire.company;
  const joined = columnOf(hire.board[c.id]?.stage ?? c.stage) === "joined";

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-8">
      <FlowBar run={run} handles={["approve-offer"]} onAction={() => setConfirm(true)} className="sticky top-[4.5rem] z-20 mb-6" />
      <PageHeader
        title={run.phase === "done" ? "Offer approved" : "Offer"}
        sub={run.phase === "done" ? `${c.name} is your pick for ${run.role}. The letter is ready for you to send.` : "Check pay and start date, then approve. Captain drafts the letter. Nothing is sent automatically."}
        actions={<Pill tone="gray">{run.title}</Pill>}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <Card className="p-6" data-testid="captain-summary">
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  <AgentAvatar agent="captain" size="xs" /> Captain&apos;s summary
                </span>
              }
              sub={`Rank ${summary.rank} of ${summary.total} · test ${summary.score}% · ${summary.recommendation}`}
            />
            <p className="px-5 pb-5 text-[13.5px] leading-relaxed text-ink-2">{summary.text}</p>
            <div className="space-y-2 border-t border-line px-5 py-4 text-[13px] leading-relaxed text-ink-2">
              <p><span className="font-semibold text-ink">Technical. </span>{summary.tech}</p>
              <p><span className="font-semibold text-ink">HR. </span>{summary.hr}</p>
            </div>
          </Card>

          <Card className="p-6" data-testid="offer-candidate">
            <div className="flex flex-wrap items-center gap-4">
              <PersonAvatar initials={c.initials} hue={c.hue} size={52} />
              <div className="min-w-0 flex-1">
                <p className="text-[18px] font-semibold tracking-tight text-ink">{c.name}</p>
                <p className="text-[13px] text-subtle">
                  {c.headline} · {c.city} · {c.experience}
                </p>
              </div>
              <MatchPill value={c.match} />
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <Stat label="Work test" value={rec?.grade ? `${rec.grade.score}%` : "–"} sub="Graded blind by Proof" />
              <Stat label="Claims verified" value={v ? `${v.verified} of ${v.total}` : "–"} sub="Checked with Olostep" />
              <Stat label="Captain" value={summary.recommendation} sub={`Rank ${summary.rank} of ${summary.total}`} />
            </div>
            <div className="mt-5 border-t border-line pt-5">
              <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-subtle">Why {c.name.split(" ")[0]}</p>
              <ReasonList reasons={c.why} />
            </div>
          </Card>

          {run.phase === "offer-drafting" && (
            <Card className="flex items-center gap-4 p-6">
              <AgentAvatar agent="captain" size="lg" mood="working" />
              <div className="flex-1 space-y-2">
                <AgentPill agent="captain">Captain is drafting the offer letter</AgentPill>
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="h-3.5 w-1/2" />
              </div>
            </Card>
          )}

          {offer.letter && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="overflow-hidden" data-testid="offer-letter">
                <CardHeader
                  title={
                    <span className="flex items-center gap-2">
                      <AgentAvatar agent="captain" size="xs" /> Offer letter draft
                    </span>
                  }
                  sub="Drafted by Captain. Not sent."
                  right={
                    <button
                      className={btn.secondary}
                      onClick={() => {
                        navigator.clipboard?.writeText(offer.letter ?? "").then(
                          () => toast.success("Letter copied"),
                          () => toast.error("Could not copy. Select the text instead."),
                        );
                      }}
                    >
                      <Copy className="size-3.5" /> Copy
                    </button>
                  }
                />
                {company.logo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={company.logo} alt="" className="m-5 mb-0 h-12 w-12 rounded-xl border border-line object-contain" />
                )}
                <pre className="m-5 whitespace-pre-wrap rounded-2xl bg-cream/60 p-5 font-sans text-[13.5px] leading-relaxed text-ink-2">{offerLetter({ company, name: c.name, role: run.role, salary: offer.salary, start: offer.start })}</pre>
                <div className="flex flex-wrap gap-2 px-5 pb-5">
                  <button type="button" className={btn.primary} onClick={() => sendOffer(run.id)} data-testid="send-offer">
                    Send offer
                  </button>
                  <button type="button" className={btn.secondary} disabled={!offer.sentAt} onClick={() => confirmJoined(c.id, run.id)} data-testid="confirm-joined">
                    Confirm joined
                  </button>
                </div>
              </Card>
            </motion.div>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="overflow-hidden">
            <CardHeader title="Offer details" sub={editable ? "You can change these before approving" : "Approved by you"} />
            <div className="space-y-4 p-5">
              <Field icon={<BadgeCheck className="size-3.5" />} label="Role">
                <p className="text-[13.5px] font-medium text-ink">{run.role}</p>
              </Field>
              <Field icon={<MapPin className="size-3.5" />} label="Location">
                <p className="text-[13.5px] font-medium text-ink">{run.location}</p>
              </Field>
              <Field icon={<IndianRupee className="size-3.5" />} label="Pay">
                <Input value={offer.salary} disabled={!editable} onChange={(e) => updateOffer(run.id, { salary: e.target.value })} className="h-9 rounded-xl" aria-label="Pay" />
              </Field>
              <Field icon={<CalendarDays className="size-3.5" />} label="Start date">
                <Input value={offer.start} disabled={!editable} onChange={(e) => updateOffer(run.id, { start: e.target.value })} className="h-9 rounded-xl" aria-label="Start date" />
              </Field>
            </div>
            {editable && (
              <div className="border-t border-line bg-cream/50 px-5 py-3.5">
                <button className={`${btn.secondary} w-full`} onClick={() => setConfirm(true)}>
                  Approve offer
                </button>
              </div>
            )}
          </Card>
          {run.phase === "done" && (
            <Card className="p-5">
              <p className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                <PartyPopper className="size-4 text-ok" /> {joined ? "Hire complete" : "Letter is ready to send"}
              </p>
              <ul className="mt-3 space-y-1.5 text-[12.5px] text-ink-2">
                <li>{run.candidates.length} candidates found by Scout</li>
                <li>{Object.values(run.verify).reduce((n, x) => n + x.verified, 0)} claims verified by Proof</li>
                <li>{run.test.recipients.length} work tests graded blind</li>
                <li>{run.events.filter((e) => e.by === "owner").length} decisions made by you</li>
              </ul>
            </Card>
          )}
        </aside>
      </div>

      <ConfirmAction
        open={confirm}
        onOpenChange={setConfirm}
        title={`Approve the offer for ${c.name}?`}
        description={`${run.role} · ${run.location} · ${offer.salary} · starts ${offer.start}. Captain drafts the letter. You send it yourself.`}
        confirmLabel="Approve offer"
        onConfirm={() => approveOffer(run.id)}
      />
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-cream/70 px-4 py-3">
      <p className="text-[11.5px] font-medium text-subtle">{label}</p>
      <p className="mt-0.5 text-[18px] font-semibold tracking-tight text-ink">{value}</p>
      <p className="text-[11.5px] text-subtle">{sub}</p>
    </div>
  );
}

function Field({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-subtle">
        {icon} {label}
      </p>
      {children}
    </div>
  );
}
