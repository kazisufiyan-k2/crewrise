"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, BadgeCheck, MapPin, Users } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/app/page-header";
import { btn } from "@/components/app/btn";
import { Pill } from "@/components/common/status";
import { PersonAvatar } from "@/components/common/person-avatar";
import { MatchPill } from "@/components/common/match-ring";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useData } from "@/hooks/use-data";
import { useHire, useHydrated } from "@/hooks/use-hire";
import { getOpenings } from "@/lib/api";
import { CANDIDATES, CANDIDATES_BY_JOB } from "@/lib/mock";
import { liveCandidates, openingOf, openingTitle } from "@/lib/hire/store";
import { templateById } from "@/lib/hire/templates";
import type { OpeningStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const statusTone: Record<OpeningStatus, "green" | "gray" | "amber" | "red"> = {
  active: "green",
  draft: "gray",
  paused: "amber",
  closed: "red",
};

export default function OpeningDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, loading } = useData(getOpenings);
  const ready = useHydrated();
  const hire = useHire();
  const opening = (data ?? []).find((o) => o.id === id);
  const people = ready
    ? [
        ...new Map(
          [
            ...CANDIDATES.filter((c) => (CANDIDATES_BY_JOB[id] ?? []).includes(c.id) || openingOf(c.id) === id),
            ...liveCandidates(hire).filter((c) => openingOf(c.id) === id || (CANDIDATES_BY_JOB[id] ?? []).includes(c.id)),
          ].map((c) => [c.id, c]),
        ).values(),
      ]
    : [];
  const run = hire.runs.find((r) => r.openingId === id && !r.seed);
  const hasTemplate = Boolean(templateById(id));

  if (loading || !ready) {
    return (
      <div className="mx-auto max-w-[960px] px-4 py-8 sm:px-8">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-6 h-32 rounded-2xl" />
      </div>
    );
  }

  if (!opening) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState
          icon={<AgentAvatar agent="scout" size="md" />}
          title="Opening not found"
          text="This folder may have been removed, or it is not in the current workspace."
          action={
            <Link href="/app/openings" className={btn.primary}>
              Back to openings
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[960px] px-4 py-8 sm:px-8">
      <Link href="/app/openings" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-subtle hover:text-ink">
        <ArrowLeft className="size-3.5" /> All openings
      </Link>
      <PageHeader
        title={opening.title}
        sub={`${opening.type} · ${opening.location}`}
        actions={
          <div className="flex flex-wrap gap-2">
            {run ? (
              <Link href={`/app/workspace/${run.id}`} className={btn.primary}>
                Continue hire <ArrowRight className="size-3.5" />
              </Link>
            ) : hasTemplate ? (
              <Link href={`/app?template=${opening.id}`} className={btn.primary}>
                Start a hire
              </Link>
            ) : (
              <Link href="/app" className={btn.primary}>
                Start a hire
              </Link>
            )}
            <Link href="/app/board" className={btn.secondary}>
              Hiring Board
            </Link>
          </div>
        }
      />

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-white px-4 py-3">
          <p className="text-[12px] font-medium text-subtle">Location</p>
          <p className="mt-1 flex items-center gap-1.5 text-[15px] font-semibold text-ink">
            <MapPin className="size-3.5 text-subtle" /> {opening.location}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-white px-4 py-3">
          <p className="text-[12px] font-medium text-subtle">People</p>
          <p className="mt-1 flex items-center gap-1.5 text-[15px] font-semibold text-ink">
            <Users className="size-3.5 text-subtle" /> {people.length || opening.candidates}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-white px-4 py-3">
          <p className="text-[12px] font-medium text-subtle">Status</p>
          <div className="mt-1 flex items-center gap-2">
            <Pill tone={statusTone[opening.status]} dot>
              {opening.status[0].toUpperCase() + opening.status.slice(1)}
            </Pill>
            <span className="flex items-center gap-1 text-[12.5px] text-subtle">
              <BadgeCheck className="size-3.5 text-ok" /> {opening.verified} verified
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-line bg-white p-5">
        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-subtle">Role</p>
        <p className="mt-2 text-[14px] text-ink-2">
          {opening.salary} · updated {opening.updated}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {opening.skills.map((s) => (
            <span key={s} className="rounded-full bg-cream px-2.5 py-1 text-[12px] font-medium text-ink-2">
              {s}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[17px] font-semibold tracking-[-0.03em] text-ink">Candidates, tests and checks</h2>
          <span className="text-[12.5px] text-subtle">{openingTitle(opening.id)}</span>
        </div>
        {people.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line bg-white px-4 py-8 text-center text-[13.5px] text-subtle">
            No candidates in this folder yet. Start a hire and Scout will add people here.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
            {people.map((c) => (
              <li key={c.id}>
                <Link href={`/app/candidates/${c.id}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-cream/50">
                  <PersonAvatar initials={c.initials} hue={c.hue} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold text-ink">{c.name}</span>
                    <span className="block truncate text-[12px] text-subtle">
                      {c.city && c.city !== "—" ? `${c.city} · ` : ""}
                      {c.headline}
                    </span>
                  </span>
                  <MatchPill value={c.match} />
                  <span className={cn("text-[12px] capitalize text-subtle")}>{c.stage.replace("-", " ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
