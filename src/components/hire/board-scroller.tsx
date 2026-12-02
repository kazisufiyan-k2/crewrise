"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Stage = { id: string; title: string };

export function BoardScroller({ children, stages }: { children: ReactNode; stages: Stage[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; sl: number; moved: boolean } | null>(null);
  const [canL, setCanL] = useState(false);
  const [canR, setCanR] = useState(false);
  const [active, setActive] = useState(stages[0]?.id);

  const sync = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setCanL(el.scrollLeft > 1);
    setCanR(max - el.scrollLeft > 1);
    const mid = el.scrollLeft + el.clientWidth / 3;
    for (const stage of stages) {
      const node = el.querySelector<HTMLElement>(`[data-stage="${stage.id}"]`);
      if (!node) continue;
      const left = node.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft;
      if (left <= mid && left + node.offsetWidth > el.scrollLeft + 24) {
        setActive(stage.id);
        break;
      }
    }
  }, [stages]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    el.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [sync]);

  const scrollByDir = (dir: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(260, el.clientWidth * 0.6), behavior: "smooth" });
  };

  const jumpTo = (id: string) => {
    const el = ref.current;
    const node = el?.querySelector<HTMLElement>(`[data-stage="${id}"]`);
    if (!el || !node) return;
    const pad = 32;
    const left = node.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft - pad;
    el.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  };

  return (
    <div className="relative mt-6" data-testid="board-scroller">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12.5px] text-subtle" data-testid="board-scroll-hint">
          Scroll for more stages — use the arrows, drag empty space on the board, or Shift + mouse wheel.
        </p>
        <div className="flex gap-1.5">
          <button
            type="button"
            aria-label="Scroll stages left"
            disabled={!canL}
            onClick={() => scrollByDir(-1)}
            className="grid size-8 place-items-center rounded-full border border-line bg-white text-ink shadow-soft transition hover:border-ink/20 disabled:opacity-35"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Scroll stages right"
            disabled={!canR}
            onClick={() => scrollByDir(1)}
            className="grid size-8 place-items-center rounded-full border border-line bg-white text-ink shadow-soft transition hover:border-ink/20 disabled:opacity-35"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
      <div className="mb-3 flex gap-1 overflow-x-auto scrollbar-thin pb-1" data-testid="board-stage-strip" aria-label="Stage overview">
        {stages.map((stage) => (
          <button
            key={stage.id}
            type="button"
            onClick={() => jumpTo(stage.id)}
            className={cn(
              "shrink-0 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition",
              active === stage.id ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-2 hover:border-ink/20",
            )}
          >
            {stage.title}
          </button>
        ))}
      </div>
      <div className="relative -mx-4 sm:-mx-8">
        {canL && (
          <div
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-background to-transparent"
            data-testid="board-fade-left"
            aria-hidden
          />
        )}
        {canR && (
          <div
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-background to-transparent"
            data-testid="board-fade-right"
            aria-hidden
          />
        )}
        <div
          ref={ref}
          className="scrollbar-thin overflow-x-auto px-4 pb-4 sm:px-8"
          onWheel={(e) => {
            if (e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
              e.currentTarget.scrollLeft += e.deltaY;
              e.preventDefault();
            }
          }}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("[data-no-pan]")) return;
            if (e.button !== 0) return;
            drag.current = { x: e.clientX, sl: e.currentTarget.scrollLeft, moved: false };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const dx = e.clientX - d.x;
            if (!d.moved && Math.abs(dx) < 6) return;
            d.moved = true;
            e.currentTarget.scrollLeft = d.sl - dx;
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerLeave={() => {
            drag.current = null;
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
