"use client";

import { useHydrated, useNow } from "@/hooks/use-hire";

export function agoText(at: number, now: number) {
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "Yesterday" : `${d} days ago`;
}

export const clockText = (at: number) => new Date(at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });

/** Relative time ("8 min ago"). Renders nothing on the server so hydration never mismatches. */
export function Ago({ at, className }: { at: number; className?: string }) {
  const ready = useHydrated();
  const now = useNow();
  if (!ready) return <span className={className} />;
  return (
    <time className={className} dateTime={new Date(at).toISOString()} title={new Date(at).toLocaleString("en-IN")}>
      {agoText(at, now)}
    </time>
  );
}

/** Clock time ("10:42"). */
export function Clock({ at, className }: { at: number; className?: string }) {
  const ready = useHydrated();
  if (!ready) return <span className={className} />;
  return (
    <time className={className} dateTime={new Date(at).toISOString()}>
      {clockText(at)}
    </time>
  );
}
