"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { btn } from "@/components/app/btn";
import { apply, liveNotices, roles, signedIn, type RoleMatch } from "@/lib/student-portal/client";

export default function StudentHome() {
  const router = useRouter();
  const [list, setList] = useState<RoleMatch[]>([]);
  const [notes, setNotes] = useState<{ id: string; text: string }[]>([]);
  const [error, setError] = useState("");

  const load = () => {
    roles().then(setList).catch((err) => setError(err.message));
    liveNotices().then(setNotes).catch(() => {});
  };

  useEffect(() => {
    if (!signedIn()) {
      router.replace("/student/login");
      return;
    }
    load();
  }, [router]);

  return (
    <div data-testid="student-dashboard" className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Open roles</h1>
        <p className="mt-1 text-[13px] text-subtle">Match is against the skills on your profile. Applying adds you to that shortlist.</p>
      </div>
      {error && <p className="text-[13px] text-bad">{error}</p>}
      {notes.slice(0, 3).map((n) => (
        <p key={n.id} className="rounded-xl border border-line bg-white px-3 py-2 text-[13px]">{n.text}</p>
      ))}
      <ul className="space-y-2">
        {list.map((role) => (
          <li key={role.jobId} className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[15px] font-semibold">{role.title}</p>
                <p className="text-[12px] text-subtle">{role.location}</p>
              </div>
              <p className="text-[13px] font-semibold">{role.match}%</p>
            </div>
            {role.missing.length > 0 && (
              <ul className="mt-2 space-y-1 text-[13px] text-ink-2">
                {role.missing.map((m) => (
                  <li key={m.skill}>
                    Add {m.skill} to raise this match.{" "}
                    {m.links.map((l, i) => (
                      <span key={l.url}>
                        {i > 0 ? " · " : ""}
                        <a href={l.url} className="underline" target="_blank" rel="noreferrer">{l.title}</a>
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className={`${btn.secondary} mt-3`}
              disabled={role.applied}
              onClick={async () => {
                await apply(role.jobId);
                load();
              }}
            >
              {role.applied ? "Applied" : "Apply"}
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="text-[13px] text-subtle">No open roles match your target yet. Complete your profile first.</li>}
      </ul>
      <Link href="/student/applications" className="text-[13px] font-medium underline">Application status</Link>
    </div>
  );
}
