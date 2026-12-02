"use client";

import { useEffect, useState } from "react";
import { Pill } from "@/components/common/status";
import { waLink } from "@/lib/hire/portfolio";
import type { Candidate } from "@/lib/types";
import { isLiveApi } from "@/lib/api";
import { loadBag, SEED } from "@/lib/student-portal/demo";
import { downloadResume } from "@/lib/student/download";
import { hasProfileResume, profileToResume, type ProfileLike } from "@/lib/student/profile-resume";

export function isRegistered(c: { source?: string; badges?: string[] }) {
  return c.source === "RiseCrew" || (c.badges || []).includes("RiseCrew registered");
}

/** Compact proof line for a RiseCrew student sitting next to an external result. */
export function RegisteredMini({ c }: { c: Candidate }) {
  if (!isRegistered(c)) return null;
  return (
    <div className="mt-1.5 space-y-1">
      <Pill tone="brand" className="h-5 px-2 text-[10.5px]">RiseCrew registered</Pill>
      {c.skills.length > 0 && (
        <p className="truncate text-[11.5px] text-ink-2">Skills: {c.skills.slice(0, 3).join(", ")}</p>
      )}
      {c.workTest?.score != null && <p className="text-[11.5px] text-ink-2">Test score {c.workTest.score}</p>}
      {c.whatsapp && <a className="text-[11.5px] text-ink underline" href={waLink(c.whatsapp, `Hi ${c.name.split(" ")[0]}`)}>WhatsApp</a>}
    </div>
  );
}

export function StudentDossier({ candidateId }: { candidateId: string }) {
  const userId = candidateId.match(/^reg-([0-9a-f]{12})-/)?.[1];
  const [data, setData] = useState<ProfileLike & {
    headline?: string;
    education?: { school?: string };
    skills?: string[];
    skillLevels?: Record<string, string>;
    whatsapp?: string;
    cvText?: string;
    tests?: { score: number }[];
    experience?: { company: string; role: string; type?: string }[];
    projects?: { name?: string; title?: string; tech?: string; overview?: string; description?: string }[];
  } | null>(null);
  const [making, setMaking] = useState(false);
  useEffect(() => {
    if (!isLiveApi()) {
      // Demo mode: the registered student lives in this browser
      const stu = [...loadBag().students, ...SEED].find((x) => `reg-${x.id}` === candidateId || candidateId.startsWith(`reg-${x.id}-`));
      if (stu && stu.openToWork) {
        const { password: _pw, ...rest } = stu;
        void _pw;
        void Promise.resolve().then(() => setData({ ...rest, whatsapp: stu.phone }));
      }
      return;
    }
    if (!userId) return;
    const base = process.env.NEXT_PUBLIC_API_URL;
    if (!base) return;
    fetch(`${base}/student-portal/shared/${userId}`).then((r) => (r.ok ? r.json() : null)).then(setData).catch(() => {});
  }, [userId, candidateId]);
  if (!data) return null;
  const canCv = hasProfileResume(data);
  const getCv = async () => {
    setMaking(true);
    try {
      await downloadResume(profileToResume(data), "pdf");
    } finally {
      setMaking(false);
    }
  };
  return (
    <div className="rounded-2xl border border-line bg-white p-4 text-[13px] shadow-soft">
      <div className="flex items-center justify-between gap-2">
        <Pill tone="brand">RiseCrew registered</Pill>
        {canCv && (
          <button type="button" onClick={getCv} disabled={making} className="inline-flex h-7 items-center rounded-full border border-line bg-white px-3 text-[12px] font-medium text-ink shadow-soft transition hover:border-ink/25 disabled:opacity-50">
            {making ? "Making PDF" : "Download CV (PDF)"}
          </button>
        )}
      </div>
      {data.headline && <p className="mt-2 font-medium">{data.headline}</p>}
      {data.education?.school && <p className="text-subtle">{data.education.school}</p>}
      {data.skills && data.skills.length > 0 && (
        <p className="mt-1">Skills: {data.skills.slice(0, 6).map((name) => data.skillLevels?.[name] ? `${name} (${data.skillLevels[name]})` : name).join(", ")}</p>
      )}
      {data.tests && data.tests[0] && <p>Test score {data.tests[0].score}</p>}
      {data.whatsapp && <a className="mt-1 inline-block underline" href={waLink(data.whatsapp, "Hi")}>WhatsApp</a>}
      {data.experience && data.experience.length > 0 && (
        <ul className="mt-2 space-y-1">
          {data.experience.slice(0, 3).map((item) => (
            <li key={`${item.company}-${item.role}`}>{item.role} at {item.company}{item.type ? ` · ${item.type}` : ""}</li>
          ))}
        </ul>
      )}
      {data.projects && data.projects.length > 0 && (
        <ul className="mt-2 space-y-1">
          {data.projects.slice(0, 3).map((item) => (
            <li key={`${item.name || item.title || "project"}-${item.tech || ""}`}>
              <span className="font-medium">{item.name || item.title}</span>
              {item.tech ? ` · ${item.tech}` : ""}
              {item.overview || item.description ? ` — ${item.overview || item.description}` : ""}
            </li>
          ))}
        </ul>
      )}
      {data.cvText && <pre className="mt-2 max-h-36 overflow-auto whitespace-pre-wrap font-sans text-[12px] text-ink-2">{data.cvText}</pre>}
    </div>
  );
}
