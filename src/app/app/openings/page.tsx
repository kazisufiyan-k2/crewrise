"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { FolderPlus, MapPin, Plus, Users, BadgeCheck, Search } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader, EmptyState } from "@/components/app/page-header";
import { btn } from "@/components/app/btn";
import { Pill } from "@/components/common/status";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { useData } from "@/hooks/use-data";
import { createOpening, getOpenings } from "@/lib/api";
import type { Opening, OpeningStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

/* One brand color for live openings, quiet neutrals for the rest. Agent colors are kept for agents. */
const FOLDER: Record<OpeningStatus, { back: string; front: string }> = {
  active: { back: "#c7caf5", front: "linear-gradient(160deg,#6a6ce0 0%,#3f3bc0 100%)" },
  draft: { back: "#E8DFCF", front: "linear-gradient(160deg,#B9AE98 0%,#8E8571 100%)" },
  paused: { back: "#d5d3dc", front: "linear-gradient(160deg,#8c8a9c 0%,#625f74 100%)" },
  closed: { back: "#E4E0DA", front: "linear-gradient(160deg,#A8A39B 0%,#7A766F 100%)" },
};

const statusTone: Record<OpeningStatus, "green" | "gray" | "amber" | "red"> = { active: "green", draft: "gray", paused: "amber", closed: "red" };

function FolderCard({ o, i }: { o: Opening; i: number }) {
  const c = FOLDER[o.status];
  return (
    <motion.div layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ delay: i * 0.05, duration: 0.45 }}>
      <Link href={`/app/openings/${o.id}`} className="group block rounded-[28px] border border-line bg-white p-3 shadow-soft transition hover:-translate-y-1 hover:shadow-float">
        <div className="relative h-44 [perspective:900px]">
          {/* back + tab */}
          <div className="absolute inset-x-1 bottom-0 top-4 rounded-[18px]" style={{ background: c.back }} />
          <div className="absolute left-1 top-0 h-8 w-28 rounded-t-[14px]" style={{ background: c.back }} />
          {/* papers */}
          <div className="absolute inset-x-6 top-7 h-32 rotate-[-3deg] rounded-xl bg-white/90 shadow-soft transition duration-500 group-hover:-translate-y-4 group-hover:rotate-[-6deg]" />
          <div className="absolute inset-x-8 top-9 h-32 rotate-[2deg] rounded-xl bg-white p-3 shadow-soft transition duration-500 group-hover:-translate-y-6 group-hover:rotate-[4deg]">
            <div className="h-1.5 w-1/2 rounded-full bg-ink/15" />
            <div className="mt-2 h-1.5 w-3/4 rounded-full bg-ink/10" />
            <div className="mt-2 flex flex-wrap gap-1">
              {o.skills.slice(0, 3).map((s) => (
                <span key={s} className="rounded-full bg-cream px-1.5 py-0.5 text-[9.5px] font-medium text-ink-2">
                  {s}
                </span>
              ))}
            </div>
          </div>
          {/* front */}
          <div
            className="absolute inset-x-0 bottom-0 h-[62%] origin-bottom rounded-[18px] p-4 text-white shadow-[0_-8px_20px_-12px_rgba(0,0,0,0.35)] transition-transform duration-500 [transform-style:preserve-3d] group-hover:[transform:rotateX(-14deg)]"
            style={{ background: c.front }}
          >
            <div className="absolute inset-0 rounded-[18px] bg-[linear-gradient(180deg,rgba(255,255,255,0.28),transparent_40%)]" />
            <div className="relative flex h-full flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">{o.type.split(" · ")[0]}</span>
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold backdrop-blur">{o.candidates} people</span>
              </div>
              <p className="text-[20px] font-semibold leading-tight tracking-[-0.03em]">{o.title}</p>
            </div>
          </div>
        </div>
        <div className="px-2 pb-1 pt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1 text-[12.5px] text-subtle">
              <MapPin className="size-3.5" /> {o.location}
            </span>
            <Pill tone={statusTone[o.status]} dot>
              {o.status[0].toUpperCase() + o.status.slice(1)}
            </Pill>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-[12.5px]">
            <span className="flex items-center gap-3 text-ink-2">
              <span className="flex items-center gap-1">
                <Users className="size-3.5 text-subtle" /> {o.candidates}
              </span>
              <span className="flex items-center gap-1">
                <BadgeCheck className="size-3.5 text-ok" /> {o.verified} verified
              </span>
            </span>
            <span className="text-subtle">{o.updated}</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

const FILTERS: ("all" | OpeningStatus)[] = ["all", "active", "draft", "paused"];

export default function OpeningsPage() {
  const router = useRouter();
  const { data, setData, loading, error } = useData(getOpenings);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", location: "India", salary: "" });
  const list = (data ?? []).filter((o) => (filter === "all" || o.status === filter) && o.title.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-8">
      <PageHeader
        title="Openings"
        sub="Your open positions. Each folder holds its candidates, tests and checks."
        actions={
          <button className={btn.primary} onClick={() => setOpen(true)}>
            <Plus className="size-4" /> New opening
          </button>
        }
      />

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-full border border-line bg-white p-1 shadow-soft">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn("relative h-8 rounded-full px-3.5 text-[13px] font-medium capitalize transition", filter === f ? "text-white" : "text-subtle hover:text-ink")}
            >
              {filter === f && <motion.span layoutId="open-filter" className="absolute inset-0 rounded-full bg-ink" />}
              <span className="relative">{f}</span>
            </button>
          ))}
        </div>
        <label className="flex h-10 items-center gap-2 rounded-full border border-line bg-white px-4 shadow-soft sm:w-64">
          <Search className="size-4 text-subtle" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search openings" className="flex-1 bg-transparent text-[13.5px] outline-none" />
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-2xl border border-bad/20 bg-bad/5 px-4 py-3 text-[13px] text-bad">
          Could not load openings. {error}
        </p>
      )}

      <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {loading &&
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-[28px] border border-line bg-white p-3">
              <Skeleton className="h-44 rounded-[18px]" />
              <Skeleton className="mt-4 h-4 w-1/2" />
              <Skeleton className="mt-3 h-3 w-3/4" />
            </div>
          ))}
        <AnimatePresence mode="popLayout">
          {list.map((o, i) => (
            <FolderCard key={o.id} o={o} i={i} />
          ))}
        </AnimatePresence>
        {!loading && (
          <motion.button
            layout
            onClick={() => setOpen(true)}
            className="group flex min-h-[300px] flex-col items-center justify-center rounded-[28px] border-2 border-dashed border-line bg-white/40 text-center transition hover:border-ink/20 hover:bg-white"
          >
            <span className="grid size-14 place-items-center rounded-2xl bg-cream transition group-hover:scale-110">
              <FolderPlus className="size-6 text-subtle" />
            </span>
            <span className="mt-4 text-[15px] font-semibold text-ink">New opening</span>
            <span className="mt-1 text-[12.5px] text-subtle">Scout will draft the checklist for you</span>
          </motion.button>
        )}
      </div>
      {!loading && list.length === 0 && (
        <div className="mt-6">
          <EmptyState icon={<Search className="size-5" />} title="No openings match" text="Try a different filter or search word." />
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md! rounded-3xl p-6">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <AgentAvatar agent="scout" size="sm" />
              <DialogTitle className="text-lg font-semibold tracking-tight">New opening</DialogTitle>
            </div>
            <DialogDescription>Add the basics. Scout will turn it into a skills checklist and you can review it before anything goes out.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!form.title.trim()) {
                toast.error("Please add a job title");
                return;
              }
              const o = await createOpening({ title: form.title, location: form.location, salary: form.salary || "Not set" });
              setData((d) => [{ ...o, tone: "rise", skills: ["Draft"] }, ...(d ?? [])]);
              setOpen(false);
              setForm({ title: "", location: "India", salary: "" });
              toast.success("Opening saved as draft", { description: "Opening the folder." });
              router.push(`/app/openings/${o.id}`);
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="t">Job title</Label>
              <Input id="t" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Billing Assistant" className="h-10 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="l">Location</Label>
                <Input id="l" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="h-10 rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="s">Salary</Label>
                <Input id="s" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} placeholder="₹20k / month" className="h-10 rounded-xl" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className={btn.secondary} onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button type="submit" className={btn.primary}>
                Save as draft
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
