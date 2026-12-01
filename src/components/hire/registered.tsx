import { Pill } from "@/components/common/status";
import type { Candidate } from "@/lib/types";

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
    </div>
  );
}
