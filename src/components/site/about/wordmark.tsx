"use client";

import { motion, useInView, useReducedMotion } from "framer-motion";
import { useRef } from "react";

const RISE = ["R", "i", "s", "e"] as const;
const CREW = ["C", "r", "e", "w"] as const;
const ease = [0.22, 1, 0.36, 1] as const;

function Letter({ letter, i, show, reduced }: { letter: string; i: number; show: boolean; reduced: boolean }) {
  return (
    <motion.span
      className="inline-block"
      initial={reduced ? false : { opacity: 0, y: 20, filter: "blur(10px)" }}
      animate={show ? { opacity: 1, y: 0, filter: "blur(0px)" } : { opacity: 0, y: 20, filter: "blur(10px)" }}
      transition={reduced ? { duration: 0 } : { duration: 0.55, delay: 0.07 * i, ease }}
    >
      {letter}
    </motion.span>
  );
}

export function RiseWordmark() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduced = useReducedMotion() ?? false;
  const show = reduced || inView;
  const afterLetters = reduced ? 0 : 0.07 * 8 + 0.15;

  return (
    <div ref={ref} className="flex flex-col items-center text-center">
      <p className="flex font-semibold leading-none tracking-[-0.07em] text-ink" style={{ fontSize: "clamp(40px, 6.2vw, 72px)" }} aria-label="RiseCrew">
        {RISE.map((l, i) => (
          <Letter key={`r${l}${i}`} letter={l} i={i} show={show} reduced={reduced} />
        ))}
        <motion.span
          className="inline-flex bg-gradient-to-r from-[#8e8fff] via-[#a78bfa] to-[#d08bff] bg-[length:200%_100%] bg-clip-text text-transparent"
          initial={false}
          animate={reduced || !show ? { backgroundPosition: "0% 50%" } : { backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
          transition={reduced ? { duration: 0 } : { duration: 8, repeat: Infinity, ease: "easeInOut" }}
        >
          {CREW.map((l, i) => (
            <Letter key={`c${l}${i}`} letter={l} i={i + 4} show={show} reduced={reduced} />
          ))}
        </motion.span>
      </p>

      <motion.span
        aria-hidden
        className="mt-3 h-[2px] w-[7.5rem] origin-center rounded-full bg-gradient-to-r from-[#8e8fff] via-[#a78bfa] to-[#d08bff]"
        initial={reduced ? false : { scaleX: 0, opacity: 0 }}
        animate={show ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
        transition={reduced ? { duration: 0 } : { duration: 0.6, delay: afterLetters, ease }}
      />

      <motion.p
        className="mt-3 text-[13.5px] font-medium tracking-[-0.01em] text-subtle"
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
        transition={reduced ? { duration: 0 } : { duration: 0.5, delay: afterLetters + 0.12, ease }}
      >
        Hire by proof, not by resume.
      </motion.p>
    </div>
  );
}
