"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronRight, Search } from "lucide-react";
import { toast } from "sonner";
import { Pill } from "@/components/common/status";
import { RoleCard } from "@/components/student/role-card";
import { CompanyLogo, ctaClass, fieldClass, ProfileChecklist, RiseSuggests, skillGaps, statusInfo, timeAgo } from "@/components/student/ui";
import { apiReachable, isLiveApi } from "@/lib/api";
import { COMPANY } from "@/lib/mock/company";
import { cn } from "@/lib/utils";
import { applications, apply, getProfile, roles, saveProfile, signedIn, type Application, type Profile, type RoleMatch } from "@/lib/student-portal/client";

const ACTIVE = new Set(["applied", "shortlisted", "sourced", "test_sent", "under_review", "technical", "hr", "offer"]);

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-ink/[0.05]", className)} />;
}

export default function StudentHome() {
  const router = useRouter();
  const [list, setList] = useState<RoleMatch[] | null>(null);
  const [apps, setApps] = useState<Application[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [query, setQuery] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const [error, setError] = useState("");
  const [applying, setApplying] = useState("");
  const [company, setCompany] = useState(COMPANY.name);

  const load = useCallback(() => {
    roles().then(setList).catch((err) => { setList([]); setError(err.message); });
    applications().then(setApps).catch(() => {});
    getProfile().then(setProfile).catch(() => {});
  }, []);

  useEffect(() => {
    if (!signedIn()) {
      router.replace("/student/login");
      return;
    }
    load();
    void apiReachable().then((ok) => {
      if (!ok || !isLiveApi()) return;
      fetch(`${process.env.NEXT_PUBLIC_API_URL}/company`)
        .then((r) => r.json())
        .then((c) => {
          if (c && typeof c.name === "string" && c.name) setCompany(c.name);
        })
        .catch(() => {});
    });
  }, [router, load]);

  const q = query.trim().toLowerCase();
  const savedIds = new Set(profile?.savedRoles || []);
  const shown = (list || []).filter((r) => (!q || `${r.title} ${r.location} ${r.company || ""}`.toLowerCase().includes(q)) && (!savedOnly || savedIds.has(r.jobId)));
  const gaps = useMemo(() => skillGaps(list || []), [list]);
  const active = apps.filter((a) => ACTIVE.has(a.status));
  const stats = [
    { label: "Applications", n: apps.length, href: "/student/applications" },
    { label: "Under review", n: apps.filter((a) => ["applied", "shortlisted", "sourced", "under_review"].includes(a.status)).length, href: "/student/applications" },
    { label: "Tasks due", n: apps.filter((a) => a.status === "test_sent").length, href: "/student/applications" },
    { label: "Interviews", n: apps.filter((a) => ["technical", "hr"].includes(a.status)).length, href: "/student/applications" },
  ];

  const toggleSave = async (role: RoleMatch) => {
    if (!profile) return;
    const has = savedIds.has(role.jobId);
    const savedRoles = has ? (profile.savedRoles || []).filter((id) => id !== role.jobId) : [...(profile.savedRoles || []), role.jobId];
    setProfile({ ...profile, savedRoles });
    try {
      setProfile(await saveProfile({ ...profile, savedRoles }));
      toast.success(has ? "Removed from saved jobs" : "Saved. Find it under Saved.");
    } catch (err) {
      setProfile(profile);
      toast.error(err instanceof Error ? err.message : "Could not save that role.");
    }
  };

  const doApply = async (role: RoleMatch) => {
    setApplying(role.jobId);
    try {
      await apply(role.jobId);
      toast.success(`Applied to ${role.title}`, { description: "The hiring team will review your profile. Track it under Applications." });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not apply.");
    } finally {
      setApplying("");
    }
  };

  const addSkill = async (skill: string) => {
    if (!profile || profile.skills.includes(skill)) return;
    try {
      setProfile(await saveProfile({ ...profile, skills: [...profile.skills, skill] }));
      toast.success(`${skill} added to your skills`);
      roles().then(setList).catch(() => {});
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add that skill.");
    }
  };

  const first = profile?.name?.split(" ")[0];

  return (
    <div data-testid="student-dashboard" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink">{first ? `Hello, ${first}` : "Hello"}</h1>
          <p className="mt-1 text-[14px] text-subtle">
            {profile?.hiredRole && !profile.openToWork
              ? `You're hired as ${profile.hiredRole}. Congratulations.`
              : active.length
                ? `You have ${active.length} active ${active.length === 1 ? "application" : "applications"}. ${list ? `${(list || []).filter((r) => !r.applied).length} more roles match your profile.` : ""}`
                : "Roles that match your skills are below."}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/student/profile" className="inline-flex h-9 items-center rounded-full border border-line bg-white px-4 text-[13.5px] font-medium text-ink shadow-soft transition hover:border-ink/20">Edit profile</Link>
          <a href="#roles" className={ctaClass}>Find jobs <ArrowRight className="size-4" /></a>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-xl border border-line bg-white px-5 py-4 shadow-soft transition hover:border-rise/40">
            <p className="text-[13px] text-subtle">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-ink">{s.n}</p>
          </Link>
        ))}
      </div>

      {profile ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <ProfileChecklist score={profile.strength.score} items={profile.strength.items || []} hrefBase="/student/profile" compact />
          <RiseSuggests gaps={gaps} onAdd={(s) => void addSkill(s)} have={profile.skills} />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-52" /><Skeleton className="h-52" /></div>
      )}

      {active.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-ink">Your applications</h2>
            <Link href="/student/applications" className="inline-flex items-center gap-0.5 text-[13px] font-medium text-[#13865c] hover:underline">View all <ChevronRight className="size-4" /></Link>
          </div>
          <ul className="grid gap-3 md:grid-cols-3">
            {active.slice(0, 3).map((app) => {
              const info = statusInfo(app.status);
              const last = app.events.at(-1);
              return (
                <li key={app.id}>
                  <Link href={`/student/applications/${app.id}`} className="flex h-full items-start gap-3 rounded-xl border border-line bg-white p-4 shadow-soft transition hover:border-rise/40">
                    <CompanyLogo name={company} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold text-ink">{app.role}</span>
                      <span className="mt-1 block"><Pill tone={info.tone}>{info.label}</Pill></span>
                      {last && <span className="mt-1.5 block text-[11.5px] text-subtle">Updated {timeAgo(last.at)}</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section id="roles" className="scroll-mt-24 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold text-ink">Recommended jobs</h2>
            <p className="text-[12.5px] text-subtle">Sorted by how well your skills match</p>
          </div>
          <div className="inline-flex rounded-full border border-line bg-white p-0.5 text-[12.5px] font-medium">
            {[false, true].map((v) => (
              <button
                key={String(v)}
                type="button"
                onClick={() => setSavedOnly(v)}
                className={cn("h-8 rounded-full px-3.5 transition", savedOnly === v ? "bg-ink text-white" : "text-subtle hover:text-ink")}
              >
                {v ? `Saved (${savedIds.size})` : "All jobs"}
              </button>
            ))}
          </div>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by title, skill or city" className={`${fieldClass} h-10 pl-9`} />
        </div>
        {error && <p className="text-[13px] text-bad">{error}</p>}
        <ul className="grid gap-3 md:grid-cols-2">
          {list === null
            ? [0, 1, 2, 3].map((i) => <li key={i}><Skeleton className="h-56" /></li>)
            : shown.map((role) => (
                <li key={role.jobId}>
                  <RoleCard
                    role={role}
                    company={role.company || company}
                    saved={savedIds.has(role.jobId)}
                    busy={applying === role.jobId}
                    onApply={() => void doApply(role)}
                    onSave={() => void toggleSave(role)}
                  />
                </li>
              ))}
          {list !== null && shown.length === 0 && (
            <li className="col-span-full rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-center text-[13.5px] text-subtle">
              {savedOnly ? "No saved jobs yet. Tap the bookmark on a job to save it." : "No jobs match this search. Clear it to see all roles."}
            </li>
          )}
        </ul>
      </section>
    </div>
  );
}
