"use client";

import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export const scoreColor = (v: number) => (v >= 80 ? "#16a36a" : v >= 65 ? "#d98a07" : "#e0453a");

export function MatchRing({
  value,
  size = 160,
  stroke = 12,
  label = "match",
  color,
  className,
  duration = 1.4,
  from = 0,
}: {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
  color?: string;
  className?: string;
  duration?: number;
  /** start the count from this value instead of 0 */
  from?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const mv = useMotionValue(value);
  const offset = useTransform(mv, (v) => c - (v / 100) * c);
  const [shown, setShown] = useState(from);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      mv.set(value);
      setShown(Math.round(value));
      return;
    }
    mv.set(from);
    setShown(Math.round(from));
    const ctrl = animate(mv, value, { duration, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setShown(Math.round(v)) });
    return () => ctrl.stop();
  }, [inView, value, mv, duration, reduce]);

  const col = color ?? scoreColor(value);
  return (
    <div ref={ref} className={cn("relative inline-grid place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EFE8DC" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={col}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          style={{ strokeDashoffset: offset }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="font-semibold tabular-nums tracking-[-0.04em] text-ink" style={{ fontSize: size * 0.26, lineHeight: 1 }}>
            {inView ? shown : Math.round(value)}
            <span style={{ fontSize: size * 0.13 }} className="align-top text-subtle">
              %
            </span>
          </div>
          {label && (
            <div className="mt-1 text-[11px] font-medium uppercase tracking-[0.12em] text-subtle" style={{ fontSize: Math.max(10, size * 0.07) }}>
              {label}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function MatchPill({ value, className }: { value: number; className?: string }) {
  return (
    <span
      className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2 text-xs font-semibold tabular-nums", className)}
      style={{ background: `${scoreColor(value)}14`, color: scoreColor(value) }}
    >
      <span className="size-1.5 rounded-full" style={{ background: scoreColor(value) }} />
      {value}%
    </span>
  );
}
