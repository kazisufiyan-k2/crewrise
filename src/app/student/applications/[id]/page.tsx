"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { btn } from "@/components/app/btn";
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

  return (
    <div className="space-y-4 text-[13px]">
      <h1 className="text-xl font-semibold tracking-tight">{app.role}</h1>
      <p className="text-subtle">Status: {app.status.replaceAll("_", " ")}</p>
      {app.score != null && <p>Passed test for {app.role}: score {app.score}. {app.review}</p>}
      {token && (
        <p>
          Task deadline {app.deadlineAt || "shown on the task"}.{" "}
          <a className="underline" href={`${origin}/submit/${token}`}>Submit link</a>
        </p>
      )}
      <ol className="space-y-1">
        {app.events.map((ev) => (
          <li key={ev.at + ev.label}>{ev.label} · {new Date(ev.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</li>
        ))}
      </ol>
      {app.status === "offer" && app.letter && (
        <pre className="whitespace-pre-wrap rounded-2xl border border-line bg-white p-4 font-sans">{app.letter}</pre>
      )}
      {app.status === "offer" && !app.decision && (
        <div className="flex gap-2">
          <button type="button" className={btn.primary} onClick={() => decide(app.id, "accept").then(load)}>Accept offer</button>
          <button type="button" className={btn.secondary} onClick={() => decide(app.id, "decline").then(load)}>Decline</button>
        </div>
      )}
      {error && <p className="text-bad">{error}</p>}
      {!isLiveApi() && app.submitToken && <p className="text-subtle">Submit on the link above. This page stays in your student area.</p>}
    </div>
  );
}
