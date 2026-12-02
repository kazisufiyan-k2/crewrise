/** Shared button class recipes for the app, so every button looks the same. */
export const btn = {
  primary:
    "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-ink px-4 text-[13.5px] font-medium text-white transition hover:bg-ink-2 active:translate-y-px disabled:opacity-50 disabled:pointer-events-none",
  secondary:
    "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-4 text-[13.5px] font-medium text-ink transition hover:border-ink/20 active:translate-y-px disabled:opacity-50",
  ghost:
    "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-[13.5px] font-medium text-subtle transition hover:bg-white hover:text-ink",
  danger:
    "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-bad/20 bg-white px-4 text-[13.5px] font-medium text-bad transition hover:bg-bad/5 active:translate-y-px",
  sm: "h-8! px-3! text-[12.5px]!",
};
