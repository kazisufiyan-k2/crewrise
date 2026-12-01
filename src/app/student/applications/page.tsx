"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/app/page-header";
import { btn } from "@/components/app/btn";
import { ist, stepIndex, Stepper } from "@/components/student/ui";
import { applications, signedIn, type Application } from "@/lib/student-portal/client";

function datesFor(app: Application) {
  const dates: Record<number, string> = {};
  for (const ev of app.events) {
    const i = stepIndex(ev.status);
    if (!dates[i]) dates[i] = ist(ev.at);
  }
  return dates;
}

export function ApplicationCard({ app }: { app: Application }) {
  return (
    <Card className="rounded-xl p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="text-[15px] font-semibold text-ink">{app.role}</p>
          <p className="text-[12px] capitalize text-subtle">{app.status.replaceAll("_", " ")}</p>
          {app.deadlineAt && <p className="text-[12px] text-subtle">Task deadline {ist(app.deadlineAt)}</p>}
        </div>
        <Link href={`/student/applications/${app.id}`} className="text-[13px] font-medium text-ink underline">Open</Link>
      </div>
      <Stepper status={app.status} dates={datesFor(app)} />
    </Card>
  );
}

export default function ApplicationsPage() {
  const router = useRouter();
  const [list, setList] = useState<Application[]>([]);

  useEffect(() => {
    if (!signedIn()) {
      router.replace("/student/login");
      return;
    }
    applications().then(setList).catch(() => setList([]));
  }, [router]);

  return (
    <div data-testid="student-tracker" className="space-y-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink">Applications</h1>
        <p className="mt-1 text-[14px] text-subtle">Each step, with the date it happened.</p>
      </div>
      <ul className="space-y-3">
        {list.map((app) => (
          <li key={app.id}><ApplicationCard app={app} /></li>
        ))}
      </ul>
      {list.length === 0 && (
        <Card className="rounded-xl px-6 py-10 text-center">
          <p className="text-[15px] font-semibold text-ink">No applications yet</p>
          <p className="mt-1 text-[13px] text-subtle">When you apply, each step shows up here with its date.</p>
          <Link href="/student" className={`${btn.primary} mt-4`}>Browse roles</Link>
        </Card>
      )}
    </div>
  );
}
