"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const KEY = "risecrew-sidebar-collapsed";
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

const readCollapsed = () => {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

let mobileOpen = false;
const readMobile = () => mobileOpen;

export function setCollapsed(value: boolean) {
  try {
    window.localStorage.setItem(KEY, value ? "1" : "0");
  } catch {
    /* ignore write errors (private mode) */
  }
  emit();
}

export function toggleCollapsed() {
  setCollapsed(!readCollapsed());
}

export function setMobileOpen(value: boolean) {
  mobileOpen = value;
  emit();
}

export function toggleMobile() {
  setMobileOpen(!mobileOpen);
}

/** Shared sidebar state: a collapsed rail (saved) and the mobile drawer. */
export function useSidebar() {
  const stored = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const mobile = useSyncExternalStore(subscribe, readMobile, () => false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 0);
    return () => window.clearTimeout(t);
  }, []);
  return {
    // First paint matches the server (expanded). Then we apply the saved state.
    collapsed: ready ? stored : false,
    mobileOpen: mobile,
    setCollapsed,
    toggleCollapsed,
    setMobileOpen,
    toggleMobile,
  };
}

export function useSidebarHotkeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "b") return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      e.preventDefault();
      if (window.matchMedia("(min-width: 1024px)").matches) toggleCollapsed();
      else toggleMobile();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
