"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { activeRun, findRun, getServerState, getState, subscribe } from "@/lib/hire/store";

const noop = () => () => {};

/** Whole hiring state. Server render and the first client paint use the seed state, then the saved state loads. */
export function useHire() {
  return useSyncExternalStore(subscribe, getState, getServerState);
}

/** False during server render and hydration, true after. Use it before showing saved runs or clock times. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

/** The run named in ?run=, or the active run. */
export function useCurrentRun() {
  const s = useHire();
  const params = useSearchParams();
  const id = params.get("run");
  return (id ? findRun(s, id) : undefined) ?? activeRun(s);
}

/** Re-render on an interval so relative times stay fresh. */
export function useNow(every = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(t);
  }, [every]);
  return now;
}
