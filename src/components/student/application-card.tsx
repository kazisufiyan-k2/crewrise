"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight, MapPin } from "lucide-react";
import { Pill } from "@/components/common/status";
import { CompanyLogo, ist, istDay, statusInfo, stepIndex, Stepper } from "@/components/student/ui";
import { getOpenings } from "@/lib/api";
import { COMPANY } from "@/lib/mock/company";
import type { Application } from "@/lib/student-portal/client";
import type { Opening } from "@/lib/types";

export function stepDates(app: Application) {
  const dates: Record<number, string> = {};
  for (const ev of app.events) {
    if (ev.status === "rejected" || ev.status === "withdrawn") continue;
    const i = stepIndex(ev.status);
    if (!dates[i]) dates[i] = istDay(ev.at);
  }
  return dates;
}

/** Opening details (location, type, salary) keyed by id. Works in demo and live mode. */
export function useOpenings() {
  const [map, setMap] = useState<Record<string, Opening>>({});
  useEffect(() => {
    getOpenings()
      .then((rows) => setMap(Object.fromEntries(rows.map((o) => [o.id, o]))))
      .catch(() => {});
  }, []);
  return map;
}

export function ApplicationCard({ app, opening, company = COMPANY.name }: { app: Application; opening?: Opening; company?: string }) {
  const info = statusInfo(app.status);
  const applied = app.events[0]?.at;
  return (
    <article data-testid="application-card" className="rounded-2xl border border-line bg-white p-5 shadow-soft transition hover:border-rise/40">
      <div className="flex items-start gap-3">
        <CompanyLogo name={company} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15.5px] font-semibold text-ink">{app.role}</h3>
            <Pill tone={info.tone}>{info.label}</Pill>
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[12.5px] text-subtle">
            <span>{company}</span>
            {opening?.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{opening.location}</span>}
            {applied && <span>Applied {istDay(applied)}</span>}
          </p>
        </div>
      </div>
      <div className="mt-4">
        <Stepper status={app.status} dates={stepDates(app)} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <p className="min-w-0 flex-1 text-[12.5px] text-ink-2">
          {app.status === "test_sent" && app.deadlineAt ? <>Task due <b className="font-semibold">{ist(app.deadlineAt)}</b>. </> : null}
          {info.next}
        </p>
        <Link href={`/student/applications/${app.id}`} className="inline-flex h-8 items-center gap-0.5 rounded-full border border-line bg-white px-3 text-[12.5px] font-medium text-ink transition hover:border-rise/40 hover:text-[#13865c]">
          View details <ChevronRight className="size-3.5" />
        </Link>
      </div>
    </article>
  );
}
