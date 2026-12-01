"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { btn } from "@/components/app/btn";
import { Input } from "@/components/ui/input";
import { getProfile, runProof, saveProfile, signedIn, type Profile } from "@/lib/student-portal/client";
import { readResumeFile } from "@/lib/student/parse-file";

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!signedIn()) {
      router.replace("/student/login");
      return;
    }
    getProfile().then(setProfile).catch((err) => setError(err.message));
  }, [router]);

  if (!profile) return <p className="text-[13px] text-subtle">{error || "Loading profile…"}</p>;

  const set = (patch: Partial<Profile>) => setProfile({ ...profile, ...patch });

  const save = async (extra?: Partial<Profile>) => {
    setBusy(true);
    setError("");
    try {
      setProfile(await saveProfile({ ...profile, ...extra }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="student-profile" className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Profile</h1>
        <p className="mt-1 text-[13px] text-subtle">Strength {profile.strength.score}%. {profile.strength.next}</p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/10">
          <div className="h-full bg-ink" style={{ width: `${profile.strength.score}%` }} />
        </div>
      </div>
      <div className="space-y-3 rounded-2xl border border-line bg-white p-4">
        <Input value={profile.name} onChange={(e) => set({ name: e.target.value })} placeholder="Name" className="h-9 rounded-xl" />
        <Input value={profile.city} onChange={(e) => set({ city: e.target.value })} placeholder="City" className="h-9 rounded-xl" />
        <Input value={profile.targets.join(", ")} onChange={(e) => set({ targets: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} placeholder="Target roles, comma separated" className="h-9 rounded-xl" />
        <Input value={profile.skills.join(", ")} onChange={(e) => set({ skills: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} placeholder="Skills, comma separated" className="h-9 rounded-xl" />
        <Input value={profile.github} onChange={(e) => set({ github: e.target.value })} placeholder="GitHub URL" className="h-9 rounded-xl" />
        <Input value={profile.linkedin} onChange={(e) => set({ linkedin: e.target.value })} placeholder="LinkedIn URL (link only)" className="h-9 rounded-xl" />
        <Input value={profile.portfolio} onChange={(e) => set({ portfolio: e.target.value })} placeholder="Portfolio URL (optional)" className="h-9 rounded-xl" />
        <Input value={profile.availability} onChange={(e) => set({ availability: e.target.value })} placeholder="Availability / notice period" className="h-9 rounded-xl" />
        <Input value={profile.salary} onChange={(e) => set({ salary: e.target.value })} placeholder="Expected salary (optional)" className="h-9 rounded-xl" />
        <label className="flex items-center gap-2 text-[13px]">
          <input type="checkbox" checked={profile.openToWork} onChange={(e) => set({ openToWork: e.target.checked })} />
          Open to work
        </label>
        <label className="block text-[13px] text-subtle">
          CV (PDF or Word)
          <input
            type="file"
            accept=".pdf,.docx,application/pdf"
            className="mt-1 block text-[13px]"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const cvText = await readResumeFile(file, { minChars: 8 });
                await save({ cvText });
              } catch (err) {
                setError(err instanceof Error ? err.message : "Could not read that file.");
              }
            }}
          />
        </label>
        {error && <p className="text-[13px] text-bad">{error}</p>}
        <div className="flex gap-2">
          <button type="button" className={btn.primary} disabled={busy} onClick={() => save()}>Save</button>
          <button
            type="button"
            className={btn.secondary}
            disabled={busy}
            onClick={async () => {
              await save();
              setProfile(await runProof());
            }}
          >
            Check GitHub
          </button>
        </div>
      </div>
      {profile.proof && (
        <div className="rounded-2xl border border-line bg-white p-4 text-[13px]">
          <p className="font-medium">{profile.proof.note}</p>
          <ul className="mt-2 space-y-1">
            {profile.proof.skills.map((s) => (
              <li key={s.name}>{s.evidence}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
