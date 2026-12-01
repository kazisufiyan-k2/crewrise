"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { applications, signedIn, type Application } from "@/lib/student-portal/client";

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
      <h1 className="text-xl font-semibold tracking-tight">Applications</h1>
      <ul className="space-y-2">
        {list.map((app) => (
          <li key={app.id} className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-center justify-between">
              <p className="text-[15px] font-semibold">{app.role}</p>
              <p className="text-[12px] text-subtle">{app.status.replaceAll("_", " ")}</p>
            </div>
            <ol className="mt-2 space-y-1 text-[13px] text-ink-2">
              {app.events.map((ev) => (
                <li key={ev.at + ev.status}>{ev.label} · {new Date(ev.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" })}</li>
              ))}
            </ol>
            <Link href={`/student/applications/${app.id}`} className="mt-2 inline-block text-[13px] underline">Open</Link>
          </li>
        ))}
        {list.length === 0 && <li className="text-[13px] text-subtle">No applications yet.</li>}
      </ul>
    </div>
  );
}
