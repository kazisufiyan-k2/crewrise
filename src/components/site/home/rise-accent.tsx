"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const MAX_X = 3.2;
const MAX_Y = 2.2;

export function RiseAccent() {
  const ref = useRef<HTMLDivElement>(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduce(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (reduce) return;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (coarse) {
      let step = 0;
      const id = window.setInterval(() => {
        step += 1;
        setLook({
          x: Math.cos(step * 0.7) * (MAX_X * 0.7),
          y: Math.sin(step * 0.45) * (MAX_Y * 0.65),
        });
      }, 900);
      return () => window.clearInterval(id);
    }
    const move = (event: PointerEvent) => {
      const box = ref.current?.getBoundingClientRect();
      if (!box) return;
      const dx = (event.clientX - (box.left + box.width / 2)) / (box.width * 0.65);
      const dy = (event.clientY - (box.top + box.height * 0.46)) / (box.height * 0.65);
      const clamp = (n: number, limit: number) => Math.max(-limit, Math.min(limit, n));
      setLook({ x: clamp(dx, 1) * MAX_X, y: clamp(dy, 1) * MAX_Y });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [reduce]);

  const shift = reduce ? undefined : { transform: `translate(${look.x}px, ${look.y}px)` };

  return (
    <div ref={ref} className="rc-rise relative mx-auto h-[168px] w-[132px] sm:h-[196px] sm:w-[156px]">
      <span className="rc-rise-glow pointer-events-none absolute bottom-1 left-1/2 h-5 w-[70%] -translate-x-1/2 rounded-[50%] bg-[#22b07d]/45 blur-md" aria-hidden />
      <Image src="/mascots/rise-working.png" alt="Rise, the career coach" fill priority sizes="156px" className="rc-rise-img object-contain object-bottom" draggable={false} />
      <span className="rc-pupil rc-pupil-l" style={shift} aria-hidden />
      <span className="rc-pupil rc-pupil-r" style={shift} aria-hidden />
      {!reduce && (
        <>
          <span className="rc-lid rc-lid-l" aria-hidden />
          <span className="rc-lid rc-lid-r" aria-hidden />
        </>
      )}
    </div>
  );
}
