"use client";

import Image from "next/image";
import { motion, type TargetAndTransition, type Transition } from "framer-motion";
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
  const m = moodMotion[mood];
  const src = mood === "happy" ? a.img.happy : a.img.working;

  return (
    <div className={cn("relative select-none", className)} style={{ width: size, height: size }}>
      {shadow && (
        <motion.div
          className="absolute bottom-0 left-1/2 h-[9%] w-[62%] -translate-x-1/2 rounded-[50%] bg-ink/15 blur-[6px]"
          animate={mood === "happy" ? { scaleX: [1, 0.72, 1], opacity: [0.9, 0.5, 0.9] } : { scaleX: [1, 0.94, 1] }}
          transition={{ duration: mood === "happy" ? 1.1 : 3.4, repeat: Infinity, ease: "easeInOut", repeatDelay: mood === "happy" ? 0.25 : 0 }}
        />
      )}
      <motion.div
        key={mood}
        className="absolute inset-x-0 bottom-[4%] top-0 origin-bottom"
        animate={still ? undefined : m.animate}
        transition={still ? undefined : m.transition}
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

      {mood === "happy" && (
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
