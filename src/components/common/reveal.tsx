"use client";

import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";

/** Stay at full opacity. The slide runs only when the block is on screen, and never if motion is reduced or the observer does not fire. */
export function revealProps(reduce: boolean | null, delay = 0, shift: { x?: number; y?: number } = {}) {
  const x = shift.x ?? 0;
  const y = shift.y ?? 0;
  return {
    initial: reduce ? (false as const) : { opacity: 1, x, y },
    whileInView: { opacity: 1, x: 0, y: 0 },
    viewport: { once: true as const, amount: 0.15 },
    transition: reduce ? { duration: 0 } : { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] as const },
  };
}

export function Reveal({
  delay = 0,
  y = 24,
  children,
  className,
  ...rest
}: HTMLMotionProps<"div"> & { delay?: number; y?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div {...revealProps(reduce, delay, { y })} className={className} {...rest}>
      {children}
    </motion.div>
  );
}

export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-1 text-[12px] font-medium text-ink-2 shadow-soft backdrop-blur ${className}`}>
      {children}
    </span>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  sub,
  align = "center",
  className = "",
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  sub?: React.ReactNode;
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <Reveal className={`${align === "center" ? "mx-auto text-center" : ""} max-w-2xl ${className}`}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="mt-4 text-balance text-[34px] font-semibold leading-[1.05] tracking-[-0.045em] text-ink sm:text-[48px]">{title}</h2>
      {sub && <p className="mt-4 text-pretty text-[16px] leading-relaxed text-subtle sm:text-[17px]">{sub}</p>}
    </Reveal>
  );
}
