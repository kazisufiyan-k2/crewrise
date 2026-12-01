"use client";

import { motion, type HTMLMotionProps } from "framer-motion";

export function Reveal({
  delay = 0,
  y = 24,
  children,
  className,
  ...rest
}: HTMLMotionProps<"div"> & { delay?: number; y?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
      {...rest}
    >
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
