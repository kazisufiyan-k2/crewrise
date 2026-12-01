"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { btn } from "@/components/app/btn";
import { Card } from "@/components/app/page-header";
import { AgentNote, ist, stepIndex, Stepper } from "@/components/student/ui";
import { applications, decide, signedIn, type Application } from "@/lib/student-portal/client";
import { isLiveApi } from "@/lib/api";
import { getState } from "@/lib/hire/store";

export default function ApplicationDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [app, setApp] = useState<Application | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(() => applications().then((rows) => setApp(rows.find((r) => r.id === id) ?? null)), [id]);

  useEffect(() => {
    if (!signedIn()) {
      router.replace("/student/login");
      return;
    }
    load().catch((err) => setError(err.message));
  }, [router, load]);

  if (!app) return <p className="text-[13px] text-subtle">{error || "Loading…"}</p>;
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const local = !isLiveApi() ? Object.values(getState().assignments).find((a) => a.candidateId === app.candidateId) : undefined;
  const token = app.submitToken || local?.token || "";
  const dates: Record<number, string> = {};
  for (const ev of app.events) {
    const i = stepIndex(ev.status);
    if (!dates[i]) dates[i] = ist(ev.at);
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.04em] text-ink">{app.role}</h1>
        <p className="mt-1 text-[13px] capitalize text-subtle">{app.status.replaceAll("_", " ")}</p>
      </div>
      <Card className="p-4">
        <Stepper status={app.status} dates={dates} />
      </Card>
      {app.score != null && <AgentNote agent="proof" title="Proof agent verified" text={`Passed test for ${app.role}: score ${app.score}. ${app.review || ""}`} />}
      {token && (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="text-[13.5px] font-semibold text-ink">Work test</p>
            <p className="text-[12.5px] text-subtle">Deadline {app.deadlineAt ? ist(app.deadlineAt) : "shown on the task"}</p>
          </div>
          <a className={btn.primary} href={`${origin}/submit/${token}`}>Submit</a>
        </Card>
      )}
      {app.status === "offer" && app.letter && (
        <Card className="p-4">
          <p className="text-[13.5px] font-semibold">Offer</p>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-ink-2">{app.letter}</pre>
          {!app.decision && (
            <div className="mt-3 flex gap-2">
              <button type="button" className={btn.primary} onClick={() => decide(app.id, "accept").then(load)}>Accept offer</button>
              <button type="button" className={btn.secondary} onClick={() => decide(app.id, "decline").then(load)}>Decline</button>
            </div>
          )}
        </Card>
      )}
      {app.decision && <p className="text-[13px] text-subtle">You {app.decision === "accept" ? "accepted" : "declined"} this offer.</p>}
      {error && <p className="text-[13px] text-bad">{error}</p>}
    </div>
  );
}
