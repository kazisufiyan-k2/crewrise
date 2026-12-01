"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Briefcase, Check, CircleHelp, ExternalLink, EyeOff, FileCheck2, Globe, MapPin, ScanSearch, UserX, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Card, CardHeader, EmptyState } from "@/components/app/page-header";
import { btn } from "@/components/app/btn";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { PersonAvatar } from "@/components/common/person-avatar";
import { MatchRing, scoreColor } from "@/components/common/match-ring";
import { Pill, badgeTone } from "@/components/common/status";
import { WhyButton } from "@/components/common/why-button";
import { CrustdataBadge, OlostepBadge } from "@/components/common/source-badges";
import { ConfirmAction } from "@/components/common/confirm-action";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { useData } from "@/hooks/use-data";
import { getCandidate } from "@/lib/api";
import { STAGE_TITLE, moveCard, openingOf } from "@/lib/hire/store";
import { useHire } from "@/hooks/use-hire";
import { ActorAvatar, actorName } from "@/components/hire/actor";
import { Ago } from "@/components/hire/ago";
import { testPackFor } from "@/lib/hire/templates";
import type { BoardStage, ClaimStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const NEXT: Record<BoardStage, { to: BoardStage | null; label: string }> = {
  sourced: { to: "worktest", label: "Work test" },
  worktest: { to: "verified", label: "Verified" },
  verified: { to: "interview", label: "Interview" },
  interview: { to: "offer", label: "Offer" },
  offer: { to: null, label: "Hired" },
};
const STAGE_LABEL: Record<BoardStage, string> = { sourced: "Sourced", worktest: "Work test", verified: "Verified", interview: "Interview", offer: "Offer" };

function ClaimStatusPill({ s }: { s: ClaimStatus }) {
  if (s === "verified")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-ok/10 px-2 py-0.5 text-[12px] font-semibold text-ok">
        <Check className="size-3.5" strokeWidth={3} /> Verified
      </span>
    );
  if (s === "unclear")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-warn/10 px-2 py-0.5 text-[12px] font-semibold text-[#a86a00]">
        <CircleHelp className="size-3.5" /> Unclear
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-bad/10 px-2 py-0.5 text-[12px] font-semibold text-bad">
      <X className="size-3.5" strokeWidth={3} /> False
    </span>
  );
}

export default function CandidatePage() {
  const { id } = useParams<{ id: string }>();
  const { data: c, loading } = useData(() => getCandidate(id), [id]);
  const [blind, setBlind] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const board = useHire().board;

  if (loading)
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-8">
        <Skeleton className="h-44 rounded-3xl" />
        <div className="mt-6 grid grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="mt-6 h-72 rounded-3xl" />
      </div>
    );

  if (!c)
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState
          icon={<UserX className="size-5" />}
          title="Candidate not found"
          text="This profile may have been removed from the demo."
          action={
            <Link href="/app/board" className={btn.primary}>
              Back to Hiring Board
            </Link>
          }
        />
      </div>
    );

  const entry = board[c.id];
  const cur = entry?.stage ?? c.stage;
  const next = NEXT[cur];
  const verified = c.claims.filter((x) => x.status === "verified").length;
  const displayName = blind ? "Candidate A" : c.name;

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-8">
      <Link href="/app/board" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-subtle hover:text-ink">
        <ArrowLeft className="size-3.5" /> Hiring Board
      </Link>
      <p className="mt-3 max-w-2xl text-[14px] text-subtle">Everything Proof found about this person, with a reason for every score.</p>

      {/* banner */}
      <div className="relative mt-4 overflow-hidden rounded-[28px] border border-line bg-white shadow-soft">
        <div
          className="relative h-36 sm:h-40"
          style={{
            background: blind
              ? "linear-gradient(120deg,#EFE9DE,#F7F2E9)"
              : "linear-gradient(120deg,#e6e8ff,#f1eefa 55%,#F8F8FA)",
          }}
        >
          <div className="absolute inset-0 bg-dots opacity-50" />
          <div className="absolute right-4 top-4 flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-[12.5px] font-medium text-ink-2 backdrop-blur">
            <EyeOff className="size-3.5" /> Blind view
            <Switch checked={blind} onCheckedChange={setBlind} size="sm" />
          </div>
        </div>
        <div className="relative z-10 flex flex-col gap-4 px-6 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="-mt-12 flex items-end gap-4">
            <PersonAvatar initials={c.initials} hue={c.hue} size={96} blind={blind} className="ring-4 shadow-float" />
            <div className="pb-0.5">
              <h1 className="text-[26px] font-semibold tracking-[-0.04em] text-ink">{displayName}</h1>
              <p className="text-[13.5px] text-subtle">{blind ? "Name, photo and college hidden for fair review" : c.headline}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone="brand" dot>
              {STAGE_LABEL[cur]}
            </Pill>
            {c.source === "Crustdata" ? <CrustdataBadge /> : <Pill>Resume upload</Pill>}
            <WhyButton reasons={c.why} agent="scout" title={`Why ${c.match}% match?`} className="h-9 px-3" />
            {next.to ? (
              <button className={btn.primary} onClick={() => setConfirm(true)}>
                <Check className="size-4" /> Approve to {next.label}
              </button>
            ) : (
              <Pill tone="green">Final stage</Pill>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line px-6 py-3 text-[12.5px] text-subtle">
          <span className="flex items-center gap-1.5">
            <MapPin className="size-3.5" /> {blind ? "Hidden" : c.city}
          </span>
          <span className="flex items-center gap-1.5">
            <Briefcase className="size-3.5" /> {c.experience} experience
          </span>
          <span className="flex flex-wrap items-center gap-1.5">
            {c.badges.map((b) => (
              <Pill key={b} tone={badgeTone(b)} className="h-5 text-[10.5px]">
                {b}
              </Pill>
            ))}
          </span>
        </div>
      </div>

      {/* stats */}
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { k: "Skills match", v: `${c.match}%`, s: "vs the skills checklist", col: scoreColor(c.match) },
          { k: "Blind fair score", v: `${c.blindScore}`, s: "out of 100, identity hidden", col: "#4338ca" },
          { k: "Work test", v: c.workTest?.status === "pending" || !c.workTest ? "Pending" : `${c.workTest.score}%`, s: c.workTest?.submitted ?? "Not sent", col: "#16151d" },
          { k: "Claims verified", v: `${verified}/${c.claims.length}`, s: "Checked with Olostep", col: "#16151d" },
        ].map((s, i) => (
          <motion.div key={s.k} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="rounded-2xl border border-line bg-white p-4 shadow-soft">
            <p className="text-[12px] font-medium text-subtle">{s.k}</p>
            <p className="mt-1 text-[26px] font-semibold tabular-nums tracking-[-0.04em]" style={{ color: s.col }}>
              {s.v}
            </p>
            <p className="text-[11.5px] text-subtle">{s.s}</p>
          </motion.div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <Card className="overflow-hidden">
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  <AgentAvatar agent="proof" size="sm" /> Proof&apos;s claim check
                </span>
              }
              sub="Each resume claim, the evidence found, and the result."
              right={<OlostepBadge />}
            />
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[13px]">
                <thead>
                  <tr className="border-y border-line bg-cream/60 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-subtle">
                    <th className="px-5 py-2.5 font-semibold">Claim</th>
                    <th className="px-5 py-2.5 font-semibold">Evidence</th>
                    <th className="px-5 py-2.5 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {c.claims.map((cl, i) => (
                    <motion.tr key={cl.claim} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 + i * 0.06 }} className={cn("border-b border-line last:border-0", cl.status === "false" && "bg-bad/[0.03]")}>
                      <td className="w-[34%] px-5 py-3.5 align-top font-medium text-ink">{cl.claim}</td>
                      <td className="px-5 py-3.5 align-top leading-snug text-ink-2">{cl.evidence}</td>
                      <td className="px-5 py-3.5 text-right align-top">
                        <ClaimStatusPill s={cl.status} />
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  <ScanSearch className="size-4 text-proof" /> Portfolio evidence
                </span>
              }
              sub="Pages Proof opened and the facts it pulled out. Every fact links to its source."
              right={<OlostepBadge />}
            />
            <div className="grid gap-3 p-5 md:grid-cols-2">
              {c.evidence.map((e) => (
                <div key={e.url} className="group rounded-2xl border border-line bg-gradient-to-b from-white to-cream/40 p-4 transition hover:border-proof/30">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-proof-soft text-proof">
                        <Globe className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-ink">{e.title}</p>
                        <p className="truncate font-mono text-[11.5px] text-subtle">{e.url.replace("https://", "")}</p>
                      </div>
                    </div>
                    <ExternalLink className="size-3.5 shrink-0 text-subtle" />
                  </div>
                  <ul className="mt-3 space-y-1.5">
                    {e.facts.map((f) => (
                      <li key={f} className="flex gap-2 text-[12.5px] text-ink-2">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-proof" /> {f}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11.5px] text-subtle">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#b85a06]">
                      <ScanSearch className="size-3" /> Checked with Olostep
                    </span>
                    {e.checked}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {c.workTest && c.workTest.status !== "pending" && (
            <Card className="flex flex-col items-center gap-6 p-6 sm:flex-row">
              <MatchRing value={c.workTest.score} size={120} stroke={10} label="test" />
              <div className="flex-1">
                <p className="flex items-center gap-2 text-[15px] font-semibold text-ink">
                  <FileCheck2 className="size-4" /> Work test result
                </p>
                <p className="mt-1 text-[13px] text-subtle">{testPackFor(openingOf(c.id)).task.title} · graded blind by Proof · submitted {c.workTest.submitted}</p>
                <div className="mt-3 flex gap-2">
                  <Link href="/app/board" className={cn(btn.secondary, btn.sm)}>
                    See on the board
                  </Link>
                </div>
              </div>
            </Card>
          )}
        </div>

        <aside className="space-y-5">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-[14px] font-semibold text-ink">Blind fair score</p>
              <WhyButton
                reasons={[
                  { kind: "info", text: "Name, photo, gender, age and college were hidden" },
                  { kind: "plus", text: "Score uses only work test and verified skills" },
                  { kind: "info", text: "Unclear claims count as zero, not as negative" },
                ]}
                title="How the blind score works"
              />
            </div>
            <div className="mt-4 flex items-center gap-4">
              <MatchRing value={c.blindScore} size={96} stroke={9} label="fair" color="#4338ca" />
              <p className="text-[12.5px] leading-relaxed text-subtle">Scored by Proof with identity hidden, so the score reflects skill only.</p>
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-[14px] font-semibold text-ink">Skills</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {c.skills.map((s) => (
                <span key={s} className="rounded-full border border-line bg-cream/60 px-2.5 py-1 text-[12px] font-medium text-ink-2">
                  {s}
                </span>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-[14px] font-semibold text-ink">Timeline</p>
            <ol className="relative mt-4 space-y-4 before:absolute before:bottom-1 before:left-[13px] before:top-1 before:w-px before:bg-line">
              {[...(entry?.moves ?? [])].reverse().map((m, i) => (
                <li key={`${m.at}-${i}`} className="relative flex gap-3">
                  <ActorAvatar by={m.by} size="sm" className="ring-4 ring-white" />
                  <span className="pt-0.5">
                    <span className="block text-[12.5px] leading-snug text-ink-2">
                      <b className="font-semibold text-ink">{actorName(m.by)}</b> {m.from ? `moved to ${STAGE_TITLE[m.to]}` : `added to ${STAGE_TITLE[m.to]}`} · {m.reason}
                    </span>
                    <Ago at={m.at} className="block font-mono text-[11px] text-subtle" />
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </aside>
      </div>

      {next.to && (
        <ConfirmAction
          open={confirm}
          onOpenChange={setConfirm}
          title={`Move ${c.name} to ${next.label}?`}
          description={
            next.to === "offer"
              ? "Moving to Offer means you plan to hire. Captain will draft an offer for you to review. Nothing is sent automatically."
              : `Captain will log this and update the Hiring Board. No message is sent to ${c.name.split(" ")[0]} without another approval.`
          }
          confirmLabel={`Approve to ${next.label}`}
          onConfirm={() => {
            if (!next.to) return;
            moveCard(c.id, next.to, next.to === "offer" ? "Offer approved by you" : "Approved from the profile");
            toast.success(`${c.name} moved to ${next.label}`, { description: "Saved on the Hiring Board." });
          }}
        />
      )}
    </div>
  );
}
