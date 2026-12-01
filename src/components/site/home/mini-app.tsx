import { PersonAvatar } from "@/components/common/person-avatar";
import { MatchPill } from "@/components/common/match-ring";

const COLS = [
  { t: "Sourced", c: "bg-ink/25", rows: [{ n: "Neha S.", i: "NS", m: 74, h: 1 }, { n: "Arjun M.", i: "AM", m: 71, h: 3 }] },
  { t: "Work test", c: "bg-warn", rows: [{ n: "Rohan P.", i: "RP", m: 87, h: 2 }, { n: "Kavya I.", i: "KI", m: 66, h: 4 }] },
  { t: "Verified", c: "bg-ok", rows: [{ n: "Ananya R.", i: "AR", m: 94, h: 0 }, { n: "Isha M.", i: "IM", m: 92, h: 1 }] },
  { t: "Interview", c: "bg-brand", rows: [{ n: "Aisha K.", i: "AK", m: 84, h: 2 }] },
];

/** A compact, static picture of the real Hiring Board. Used behind the hero mascots. */
export function MiniApp({ className }: { className?: string }) {
  return (
    <div className={className} aria-hidden>
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-float">
        <div className="flex h-9 items-center gap-3 border-b border-line bg-cream/70 px-4">
          <span className="flex gap-1.5">
            <i className="size-2.5 rounded-full bg-ink/12" />
            <i className="size-2.5 rounded-full bg-ink/12" />
            <i className="size-2.5 rounded-full bg-ink/12" />
          </span>
          <span className="mx-auto flex h-5 items-center rounded-md bg-white px-3 text-[10.5px] text-subtle ring-1 ring-line">risecrew.app / hiring board</span>
          <span className="w-10" />
        </div>
        <div className="flex items-center justify-between px-5 pt-4">
          <div className="text-left">
            <p className="text-[14px] font-semibold tracking-tight text-ink">AI Engineer, Bengaluru</p>
            <p className="text-[11px] text-subtle">8 candidates · 5 stages</p>
          </div>
          <span className="rounded-full bg-ink px-3 py-1 text-[11px] font-medium text-white">Send work test</span>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4 pb-24 sm:grid-cols-4 sm:pb-28">
          {COLS.map((col, ci) => (
            <div key={col.t} className={`rounded-xl bg-cream/70 p-2 ${ci > 1 ? "max-sm:hidden" : ""}`}>
              <p className="flex items-center gap-1.5 px-1 pb-2 text-left text-[11px] font-semibold text-ink-2">
                <span className={`size-1.5 rounded-full ${col.c}`} />
                {col.t}
                <span className="ml-auto font-normal text-subtle">{col.rows.length}</span>
              </p>
              <div className="space-y-2">
                {col.rows.map((r) => (
                  <div key={r.n} className="flex items-center gap-2 rounded-lg border border-line bg-white p-2 shadow-soft">
                    <PersonAvatar initials={r.i} hue={r.h} size={24} />
                    <span className="min-w-0 flex-1 truncate text-left text-[11.5px] font-medium text-ink">{r.n}</span>
                    <MatchPill value={r.m} className="h-5 px-1.5 text-[10px]" />
                  </div>
                ))}
                {col.rows.length === 1 && <div className="h-[42px] rounded-lg border border-dashed border-ink/12" />}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
