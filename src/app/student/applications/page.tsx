"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApplicationCard, useOpenings } from "@/components/student/application-card";
import { ctaClass } from "@/components/student/ui";
import { cn } from "@/lib/utils";
import { applications, signedIn, type Application } from "@/lib/student-portal/client";

const CLOSED = new Set(["joined", "rejected", "withdrawn"]);

export default function ApplicationsPage() {
  const router = useRouter();
  const [list, setList] = useState<Application[] | null>(null);
  const [tab, setTab] = useState<"active" | "closed">("active");
  const openings = useOpenings();

  useEffect(() => {
    if (!signedIn()) {
      router.replace("/student/login");
      return;
    }
    applications().then(setList).catch(() => setList([]));
  }, [router]);

  const rows = (list || []).filter((a) => (tab === "closed" ? CLOSED.has(a.status) : !CLOSED.has(a.status)));
  const closedCount = (list || []).filter((a) => CLOSED.has(a.status)).length;

  return (
    <div data-testid="student-tracker" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink">Applications</h1>
          <p className="mt-1 text-[14px] text-subtle">Every step, with the date it happened and what comes next.</p>
        </div>
        <Link href="/student#roles" className={ctaClass}>Find more jobs</Link>
      </div>
      <div className="inline-flex rounded-full border border-line bg-white p-0.5 text-[12.5px] font-medium">
        {(["active", "closed"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={cn("h-8 rounded-full px-3.5 capitalize transition", tab === t ? "bg-ink text-white" : "text-subtle hover:text-ink")}>
            {t === "active" ? `Active (${(list || []).length - closedCount})` : `Closed (${closedCount})`}
          </button>
        ))}
      </div>
      {list === null ? (
        <div className="space-y-3">{[0, 1].map((i) => <div key={i} className="h-44 animate-pulse rounded-2xl bg-ink/[0.05]" />)}</div>
      ) : rows.length ? (
        <ul className="space-y-3">
          {rows.map((app) => (
            <li key={app.id}><ApplicationCard app={app} opening={openings[app.jobId]} /></li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl border border-line bg-white px-6 py-10 text-center shadow-soft">
          <p className="text-[15px] font-semibold text-ink">{tab === "active" ? "No active applications" : "Nothing closed yet"}</p>
          <p className="mt-1 text-[13px] text-subtle">{tab === "active" ? "Apply to a role that matches your skills. Each step shows up here with its date." : "Applications that end, by offer, rejection or withdrawal, move here."}</p>
          {tab === "active" && <Link href="/student#roles" className={`${ctaClass} mt-4`}>Browse jobs</Link>}
        </div>
      )}
    </div>
  );
}
