"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Search } from "lucide-react";
import { btn } from "@/components/app/btn";
import { Card } from "@/components/app/page-header";
import { Pill } from "@/components/common/status";
import { AgentNote, fieldClass, StrengthRing } from "@/components/student/ui";
import { isLiveApi } from "@/lib/api";
import { COMPANY } from "@/lib/mock/company";
import { toast } from "sonner";
import { applications, apply, getProfile, liveNotices, roles, saveProfile, signedIn, type Application, type Profile, type RoleMatch } from "@/lib/student-portal/client";

export default function StudentHome() {
  const router = useRouter();
  const [list, setList] = useState<RoleMatch[]>([]);
  const [apps, setApps] = useState<Application[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [query, setQuery] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const [error, setError] = useState("");
  const [company, setCompany] = useState(isLiveApi() ? "Hiring team" : COMPANY.name);

  const load = () => {
    roles().then(setList).catch((err) => setError(err.message));
    applications().then(setApps).catch(() => {});
    getProfile().then(setProfile).catch(() => {});
    liveNotices().catch(() => {});
  };

  useEffect(() => {
    if (!signedIn()) {
      router.replace("/student/login");
      return;
    }
    load();
    if (!isLiveApi()) return;
    const base = process.env.NEXT_PUBLIC_API_URL;
    fetch(`${base}/company`)
      .then((r) => r.json())
      .then((c) => {
        if (c && typeof c.name === "string" && c.name) setCompany(c.name);
      })
      .catch(() => {});
  }, [router]);
  const q = query.trim().toLowerCase();
  const savedIds = new Set(profile?.savedRoles || []);
  const shown = list.filter((r) => (!q || `${r.title} ${r.location}`.toLowerCase().includes(q)) && (!savedOnly || savedIds.has(r.jobId)));
  const passed = apps.filter((a) => a.score != null).length;
  const shortlisted = apps.filter((a) => a.status !== "rejected").length;
  const matches = list.filter((r) => r.match >= 70).length;
  const next = profile?.strength.next || (shown.find((r) => !r.applied) ? "Apply to a role that matches your skills." : "Your profile is ready.");

  return (
    <div data-testid="student-dashboard" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.04em] text-ink">Hello{profile?.name ? `, ${profile.name.split(" ")[0]}` : ""}</h1>
          <p className="mt-1 text-[13.5px] text-subtle">
            {profile?.hiredRole && !profile.openToWork ? `You're hired at ${profile.hiredRole}.` : `Next: ${next}`}
          </p>
        </div>
        {profile && <StrengthRing score={profile.strength.score} />}
      </div>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {[
          ["Applications", apps.length],
          ["Shortlisted", shortlisted],
          ["Tests passed", passed],
          ["Strong matches", matches],
        ].map(([label, n]) => (
          <Card key={String(label)} className="px-4 py-3">
            <p className="text-[12px] text-subtle">{label}</p>
            <p className="mt-1 text-[22px] font-semibold tracking-tight text-ink">{n}</p>
          </Card>
        ))}
      </div>
      {profile && (
        <div className="rounded-3xl border border-line bg-white p-4 shadow-soft transition hover:-translate-y-px hover:shadow-float">
          <AgentNote agent="rise" title="Rise" text={(profile.tips && profile.tips[0]) || next} />
          {profile.tips && profile.tips.length > 1 && (
            <ul className="mt-2 space-y-1 pl-10 text-[12.5px] text-ink-2">
              {profile.tips.slice(1).map((tip) => <li key={tip}>{tip}</li>)}
            </ul>
          )}
        </div>
      )}
      {error && <p className="text-[13px] text-bad">{error}</p>}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search roles or cities" className={`${fieldClass} pl-9`} />
        <button type="button" className={`${btn.ghost} mt-2`} onClick={() => setSavedOnly((v) => !v)}>{savedOnly ? "All roles" : "Saved"}</button>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {shown.map((role) => (
          <li key={role.jobId}>
            <Card className="flex h-full flex-col p-4 transition hover:-translate-y-px hover:border-ink/15 hover:shadow-float">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[12px] text-subtle">{company}</p>
                  <p className="truncate text-[15px] font-semibold text-ink">{role.title}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[12px] text-subtle"><MapPin className="size-3.5" /> {role.location || "Remote"}</p>
                </div>
                <Pill tone={role.match >= 80 ? "green" : "brand"}>{role.match}%</Pill>
              </div>
              {role.missing.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  <div className="flex flex-wrap gap-1">
                    {role.missing.map((m) => (
                      <Pill key={m.skill} tone="gray" className="h-5 px-2 text-[10.5px]">{m.skill}</Pill>
                    ))}
                  </div>
                  <p className="text-[12px] text-ink-2">
                    Add {role.missing[0].skill} to raise this match.{" "}
                    {role.missing[0].links.map((l, i) => (
                      <span key={l.url}>
                        {i > 0 ? " · " : ""}
                        <a href={l.url} className="underline" target="_blank" rel="noreferrer">{l.title}</a>
                      </span>
                    ))}
                  </p>
                </div>
              )}
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  className={btn.secondary}
                  disabled={role.applied}
                  onClick={async () => {
                    try {
                      await apply(role.jobId);
                      toast.success("Applied. You are on that shortlist.");
                      load();
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Could not apply.");
                    }
                  }}
                >
                  {role.applied ? "Applied" : "Apply"}
                </button>
                <button
                  type="button"
                  className={btn.ghost}
                  onClick={async () => {
                    if (!profile) return;
                    const has = savedIds.has(role.jobId);
                    const savedRoles = has ? (profile.savedRoles || []).filter((id) => id !== role.jobId) : [...(profile.savedRoles || []), role.jobId];
                    try {
                      setProfile(await saveProfile({ ...profile, savedRoles }));
                      toast.success(has ? "Removed from saved roles" : "Role saved");
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : "Could not save that role.");
                    }
                  }}
                >
                  {savedIds.has(role.jobId) ? "Saved" : "Save"}
                </button>
              </div>
            </Card>
          </li>
        ))}
        {shown.length === 0 && <li className="rounded-2xl border border-dashed border-line bg-white px-4 py-6 text-[13px] text-subtle">No roles here yet. Finish your profile, or clear the search, then Apply on a match.</li>}
      </ul>
    </div>
  );
}
