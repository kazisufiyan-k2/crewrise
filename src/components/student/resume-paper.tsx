import { cn } from "@/lib/utils";
import { type Resume } from "@/lib/student/resume";

const HEAD_SECTIONS = ["experience", "projects", "education", "certifications"];

/** A small paper preview of a resume. Lines Rise added are highlighted. */
export function ResumePaper({ resume, className, highlight = false }: { resume: Resume; className?: string; highlight?: boolean }) {
  return (
    <div className={cn("rounded-2xl border border-line bg-white p-6 text-[12.5px] leading-relaxed text-ink-2 shadow-soft sm:p-7", className)}>
      {resume.name && <p className="text-center text-[18px] font-semibold tracking-tight text-ink">{resume.name}</p>}
      {resume.contact.map((c, i) => (
        <p key={i} className="text-center text-[11.5px] text-subtle">
          {c}
        </p>
      ))}
      {resume.sections.map((s) => (
        <section key={s.key + s.title} className="mt-4">
          <h4 className="border-b border-line pb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-ink">{s.title}</h4>
          <div className="mt-2 space-y-1">
            {s.lines.map((l, i) => {
              const header = !l.bullet && !l.tokens && HEAD_SECTIONS.includes(s.key) && l.text.length < 120;
              if (l.tokens) {
                return (
                  <p key={i}>
                    {l.label && <b className="font-semibold text-ink">{l.label}: </b>}
                    {l.tokens.map((t, j) => (
                      <span key={j}>
                        <span className={cn(highlight && t.added && "rounded-md bg-rise-soft px-1 py-px font-medium text-[#0e7a53] ring-1 ring-rise/30")}>{t.text}</span>
                        {j < l.tokens!.length - 1 ? ", " : ""}
                      </span>
                    ))}
                  </p>
                );
              }
              return (
                <p
                  key={i}
                  className={cn(
                    l.bullet && "relative pl-3.5 before:absolute before:left-1 before:top-[0.6em] before:size-1 before:rounded-full before:bg-ink/50",
                    header && "pt-1 font-semibold text-ink",
                  )}
                >
                  <span className={cn(highlight && l.added && "rounded-md bg-rise-soft px-1.5 py-0.5 font-medium text-[#0e7a53] ring-1 ring-rise/30 box-decoration-clone")}>{l.text}</span>
                </p>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
