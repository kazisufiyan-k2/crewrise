"use client";

import { Bookmark, BookmarkCheck, Briefcase, Check, Clock, IndianRupee, Lightbulb, MapPin } from "lucide-react";
import { CompanyLogo, ctaClass } from "@/components/student/ui";
import type { RoleMatch } from "@/lib/student-portal/client";
import { cn } from "@/lib/utils";

function matchTone(pct: number) {
  if (pct >= 75) return { label: "Strong match", cls: "bg-rise-soft text-[#13865c] ring-rise/25" };
  if (pct >= 40) return { label: "Fair match", cls: "bg-proof-soft text-[#c25f08] ring-proof/25" };
  return { label: "Low match", cls: "bg-ink/5 text-ink-2 ring-ink/10" };
}

function workMode(type?: string, location?: string) {
  const blob = `${type || ""} ${location || ""}`.toLowerCase();
  if (blob.includes("remote") && blob.includes("hybrid")) return "Hybrid / Remote";
  if (blob.includes("remote")) return "Remote";
  if (blob.includes("hybrid")) return "Hybrid";
  if (blob.includes("on site") || blob.includes("on-site") || blob.includes("onsite")) return "On-site";
  return "";
}

export function RoleCard({
  role,
  company,
  saved,
  busy,
  onApply,
  onSave,
}: {
  role: RoleMatch;
  company: string;
  saved: boolean;
  busy?: boolean;
  onApply: () => void;
  onSave: () => void;
}) {
  const tone = matchTone(role.match);
  const mode = workMode(role.type, role.location);
  const location = (role.location || "Remote").replace(/\s*\((on-site|hybrid|remote)\)\s*/i, "");
  const skills = role.skills?.length ? role.skills : role.missing.map((m) => ({ name: m.skill, have: false }));
  const gap = role.missing[0];
  const salary = role.salary && !/not set/i.test(role.salary) ? role.salary : "";
  const employment = (role.type || "").split("·")[0]?.trim();

  return (
    <article data-testid="role-card" className="group flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-rise/40 hover:shadow-float">
      <div className="flex items-start gap-3">
        <CompanyLogo name={company} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15.5px] font-semibold leading-tight text-ink">{role.title}</h3>
          <p className="mt-0.5 truncate text-[13px] text-ink-2">{company}</p>
        </div>
        <span className={cn("inline-flex shrink-0 flex-col items-end rounded-xl px-2.5 py-1 ring-1 ring-inset", tone.cls)}>
          <span className="text-[14px] font-bold leading-none">{role.match}%</span>
          <span className="mt-0.5 text-[10px] font-medium leading-none">{tone.label}</span>
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-3.5 gap-y-1 text-[12.5px] text-subtle">
        <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{location}</span>
        {mode && <span className="inline-flex items-center gap-1"><Briefcase className="size-3.5" />{mode}{employment && !/remote|hybrid|site/i.test(employment) ? ` · ${employment}` : ""}</span>}
        {salary && <span className="inline-flex items-center gap-1"><IndianRupee className="size-3.5" />{salary.replace(/^₹/, "")}</span>}
      </div>

      {skills.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Skills">
          {skills.slice(0, 6).map((s) => (
            <li
              key={s.name}
              className={cn(
                "inline-flex h-6 items-center gap-1 rounded-full px-2 text-[11.5px] font-medium",
                s.have ? "bg-rise-soft text-[#13865c]" : "border border-dashed border-line text-subtle",
              )}
            >
              {s.have && <Check className="size-3" />}
              {s.name}
            </li>
          ))}
        </ul>
      )}

      {gap && (
        <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-cream-2/70 px-2.5 py-1.5 text-[12px] text-ink-2">
          <Lightbulb className="size-3.5 shrink-0 text-proof" />
          <span className="min-w-0 truncate">
            Learn <b className="font-semibold">{gap.skill}</b> to raise this match
          </span>
          {gap.links[0] && (
            <a href={gap.links[0].url} target="_blank" rel="noreferrer" className="ml-auto shrink-0 font-semibold text-[#13865c] hover:underline">
              Free course
            </a>
          )}
        </p>
      )}

      <div className="mt-auto flex items-center gap-2 pt-4">
        {role.posted && (
          <span className="mr-auto inline-flex items-center gap-1 text-[11.5px] text-subtle"><Clock className="size-3" />{role.posted}</span>
        )}
        <button
          type="button"
          aria-label={saved ? "Remove from saved" : "Save role"}
          title={saved ? "Saved" : "Save"}
          onClick={onSave}
          className={cn(
            "grid size-9 place-items-center rounded-full border transition",
            saved ? "border-rise/40 bg-rise-soft text-[#13865c]" : "border-line bg-white text-subtle hover:border-ink/20 hover:text-ink",
            !role.posted && "ml-auto",
          )}
        >
          {saved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
        </button>
        {role.applied ? (
          <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink/5 px-4 text-[13px] font-medium text-ink-2">
            <Check className="size-4 text-rise" /> Applied
          </span>
        ) : (
          <button type="button" className={ctaClass} disabled={busy} onClick={onApply}>
            {busy ? "Applying…" : "Apply now"}
          </button>
        )}
      </div>
    </article>
  );
}
