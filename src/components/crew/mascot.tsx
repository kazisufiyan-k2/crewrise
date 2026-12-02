"use client";

import Image from "next/image";
import { motion, useReducedMotion, type TargetAndTransition, type Transition } from "framer-motion";
import { AGENTS } from "@/lib/agents";
import type { AgentId, AgentMood } from "@/lib/types";
import { cn } from "@/lib/utils";

const moodMotion: Record<AgentMood, { animate: TargetAndTransition; transition: Transition }> = {
  idle: {
    animate: { y: [0, -5, 0], scaleY: [1, 1.015, 1] },
    transition: { duration: 3.4, repeat: Infinity, ease: "easeInOut" },
  },
  thinking: {
    animate: { rotate: [-2.5, 2.5, -2.5], y: [0, -2, 0] },
    transition: { duration: 2.6, repeat: Infinity, ease: "easeInOut" },
  },
  working: {
    animate: { y: [0, -4, 0], rotate: [0, -1, 0, 1, 0] },
    transition: { duration: 0.9, repeat: Infinity, ease: "easeInOut" },
  },
  happy: {
    animate: { y: [0, -16, 0], scaleX: [1, 0.97, 1.03, 1], scaleY: [1, 1.04, 0.96, 1] },
    transition: { duration: 1.1, repeat: Infinity, ease: "easeInOut", repeatDelay: 0.25 },
  },
};

export function Sparkle({ className, delay = 0 }: { className?: string; delay?: number }) {
  return (
    <motion.svg
      viewBox="0 0 24 24"
      className={cn("absolute size-4 text-amber-400", className)}
      initial={{ scale: 0, opacity: 0, rotate: 0 }}
      animate={{ scale: [0, 1, 0.6, 1, 0], opacity: [0, 1, 1, 1, 0], rotate: [0, 45, 90] }}
      transition={{ duration: 1.8, repeat: Infinity, delay, ease: "easeInOut" }}
      aria-hidden
    >
      <path fill="currentColor" d="M12 0c.6 5.6 6.4 11.4 12 12-5.6.6-11.4 6.4-12 12-.6-5.6-6.4-11.4-12-12C5.6 11.4 11.4 5.6 12 0Z" />
    </motion.svg>
  );
}

interface MascotProps {
  agent: AgentId;
  mood?: AgentMood;
  size?: number;
  className?: string;
  shadow?: boolean;
  priority?: boolean;
  still?: boolean;
}

/**
 * Felt style crew mascot with emotion states.
 * idle: slow breathing bob. thinking: slow head tilt.
 * working: quick busy bob. happy: jump with sparkles.
 */
export function Mascot({ agent, mood = "idle", size = 160, className, shadow = true, priority, still = false }: MascotProps) {
  const a = AGENTS[agent];
  const reduce = useReducedMotion();
  const frozen = still || !!reduce;
  const m = moodMotion[mood];
  const src = mood === "happy" ? a.img.happy : a.img.working;

  return (
    <div className={cn("relative select-none", className)} style={{ width: size, height: size }}>
      {shadow && (
        <motion.div
          className="absolute bottom-0 left-1/2 h-[9%] w-[62%] -translate-x-1/2 rounded-[50%] bg-ink/15 blur-[6px]"
          animate={frozen ? undefined : mood === "happy" ? { scaleX: [1, 0.72, 1], opacity: [0.9, 0.5, 0.9] } : { scaleX: [1, 0.94, 1] }}
          transition={frozen ? undefined : { duration: mood === "happy" ? 1.1 : 3.4, repeat: Infinity, ease: "easeInOut", repeatDelay: mood === "happy" ? 0.25 : 0 }}
        />
      )}
      <motion.div
        key={mood}
        className="absolute inset-x-0 bottom-[4%] top-0 origin-bottom"
        animate={frozen ? undefined : m.animate}
        transition={frozen ? undefined : m.transition}
      >
        <Image
          src={src}
          alt={`${a.name}, ${a.role}`}
          fill
          priority={priority}
          sizes={`${Math.round(size * 2)}px`}
          className="object-contain object-bottom drop-shadow-[0_10px_14px_rgba(22,21,29,0.10)]"
          draggable={false}
        />
      </motion.div>

      {mood === "happy" && !frozen && (
        <>
          <Sparkle className="left-[2%] top-[18%]" />
          <Sparkle className="right-[0%] top-[8%] size-5" delay={0.5} />
          <Sparkle className="right-[8%] top-[52%] size-3" delay={0.9} />
          <Sparkle className="left-[10%] top-[60%] size-3" delay={1.3} />
        </>
      )}
    </div>
  );
}

/** Full-body standing row. No cards, no circle crops. Names and roles stay quiet underneath. */
export function StandingCrew({
  agents,
  moods,
  sizes,
  dark = false,
  showRole = true,
  status,
  className,
}: {
  agents: AgentId[];
  moods?: AgentMood | Partial<Record<AgentId, AgentMood>>;
  sizes?: number | Partial<Record<AgentId, number>>;
  dark?: boolean;
  showRole?: boolean;
  status?: Partial<Record<AgentId, string>>;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <ul className={cn("flex items-end justify-center", className)} data-testid="standing-crew">
      {agents.map((id, i) => {
        const a = AGENTS[id];
        const mood: AgentMood = typeof moods === "string" ? moods : (moods?.[id] ?? "idle");
        const size = typeof sizes === "number" ? sizes : (sizes?.[id] ?? (id === "captain" ? 86 : 72));
        const line = status?.[id] ?? (showRole ? a.role.replace(/ Agent$/, "") : undefined);
        return (
          <motion.li
            key={id}
            className="flex flex-col items-center px-1"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i, duration: 0.5 }}
          >
            <Mascot agent={id} mood={mood} size={size} shadow={false} priority={i < 2} />
            <p className={cn("mt-0.5 text-[12px] font-semibold tracking-tight", dark ? "text-white" : "text-ink")}>{a.name}</p>
            {line && <p className={cn("max-w-[6.5rem] text-center text-[11px] leading-snug", dark ? "text-white/60" : "text-subtle")}>{line}</p>}
          </motion.li>
        );
      })}
    </ul>
  );
}
