const MARKS = [
  { name: "Olostep", note: "portfolio checks" },
  { name: "Crustdata", note: "candidate search" },
  { name: "Gemini", note: "reasoning" },
  { name: "LangGraph", note: "agent manager" },
  { name: "Supabase", note: "data and auth" },
  { name: "Next.js", note: "web app" },
  { name: "FastAPI", note: "agent API" },
];

export function Powered() {
  const row = [...MARKS, ...MARKS];
  return (
    <section className="border-y border-line bg-white py-10">
      <p className="text-center text-[12px] font-semibold uppercase tracking-[0.16em] text-subtle">Powered by</p>
      <div className="relative mt-6 overflow-hidden mask-fade-x">
        <div className="flex w-max animate-marquee gap-14 pr-14 hover:[animation-play-state:paused]">
          {row.map((m, i) => (
            <div key={i} className="flex items-baseline gap-2 whitespace-nowrap">
              <span className="text-[22px] font-semibold tracking-[-0.04em] text-ink/80">{m.name}</span>
              <span className="text-[12px] text-subtle">{m.note}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
