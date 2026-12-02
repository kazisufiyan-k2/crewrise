"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { motion } from "framer-motion";
import { ArrowRight, Database, FileUp, GripVertical, History, Search, ShieldCheck } from "lucide-react";
import { Suspense, useMemo, useState } from "react";
import { toast } from "sonner";
import { PageHeader, Card, CardHeader } from "@/components/app/page-header";
import { btn } from "@/components/app/btn";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { PersonAvatar } from "@/components/common/person-avatar";
import { RegisteredMini } from "@/components/hire/registered";
import { MatchPill } from "@/components/common/match-ring";
import { Pill, badgeTone } from "@/components/common/status";
import { ConfirmAction } from "@/components/common/confirm-action";
import { FlowBar } from "@/components/hire/flow-bar";
import { ActorAvatar, actorName } from "@/components/hire/actor";
import { Ago } from "@/components/hire/ago";
import { useCurrentRun, useHire, useHydrated, useNow } from "@/hooks/use-hire";
import { CANDIDATES } from "@/lib/mock";
import { clockText } from "@/lib/hire/clock";
import { assignmentFor } from "@/lib/hire/closing";
import { columnOf } from "@/lib/hire/stages";
import { STAGE_TITLE, interviewPick, liveCandidates, moveCard, openOffer, openingOf, openingTitle, stepIndex } from "@/lib/hire/store";
import { CompanyDialog } from "@/components/hire/company-dialog";
import { BoardActions } from "@/components/hire/board-actions";
import { PortfolioIcons } from "@/components/hire/links";
import { BoardScroller } from "@/components/hire/board-scroller";
import type { BoardColumnId } from "@/lib/types";
import type { BoardEntry, Move } from "@/lib/hire/types";
import type { BoardStage, Candidate } from "@/lib/types";
import { cn } from "@/lib/utils";

const COLUMNS: { id: BoardColumnId; title: string; color: string; hint: string }[] = [
  { id: "sourced", title: "Sourced", color: "#9a948a", hint: "Scout adds people it finds" },
  { id: "test-sent", title: "Test sent", color: "#d98a07", hint: "The work test email is out" },
  { id: "submitted", title: "Submitted", color: "#b85a06", hint: "Waiting for Proof" },
  { id: "ai-reviewed", title: "AI reviewed", color: "#16a36a", hint: "Proof scored the submission" },
  { id: "technical", title: "Technical round", color: "#4338ca", hint: "Schedule, then mark pass or fail" },
  { id: "hr", title: "HR round", color: "#6d28d9", hint: "Schedule, then mark pass or fail" },
  { id: "offer", title: "Offer", color: "#1f2a5c", hint: "Captain's summary, then you send it" },
  { id: "joined", title: "Joined", color: "#0f766e", hint: "They accepted and started" },
];

const REASONS: Record<BoardColumnId, string[]> = {
  sourced: ["Back to the pool for now", "Needs more information"],
  "test-sent": ["Work test sent", "Asked to retake the test"],
  submitted: ["Submission received"],
  "ai-reviewed": ["Proof reviewed the work"],
  technical: ["Scheduled the technical round", "Passed the technical round"],
  hr: ["Scheduled the HR round", "Passed the HR round"],
  offer: ["Ready for an offer"],
  joined: ["Confirmed they joined"],
};

type Row = { c: Candidate; e: BoardEntry; last?: Move; flag?: string };

export default function BoardPage() {
  return (
    <Suspense fallback={null}>
      <Board />
    </Suspense>
  );
}

function LastMove({ m }: { m?: Move }) {
  if (!m) return null;
  return (
    <p className="mt-2.5 flex items-start gap-1.5 rounded-xl bg-cream/70 px-2 py-1.5 text-[11.5px] leading-snug text-ink-2" data-testid="last-move">
      <ActorAvatar by={m.by} size="xs" className="mt-px" />
      <span className="min-w-0 flex-1">
        <b className="font-semibold text-ink">{actorName(m.by)}</b> · {m.reason}
        <Ago at={m.at} className="ml-1 text-subtle" />
      </span>
    </p>
  );
}

function CardBody({ row, dragging, showOpening }: { row: Row; dragging?: boolean; showOpening?: boolean }) {
  const { c, e, last } = row;
  const badges = e.badges ?? c.badges;
  return (
    <div data-no-pan className={cn("rounded-2xl border border-line bg-white p-3.5 shadow-soft transition", dragging ? "rotate-2 shadow-float ring-2 ring-brand/30" : "hover:border-ink/15 hover:shadow-float")}>
      <div className="flex items-start gap-2.5">
        <PersonAvatar initials={c.initials} hue={c.hue} size={34} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-semibold text-ink">{c.name}</p>
          <p className="truncate text-[12px] text-subtle">{showOpening ? openingTitle(openingOf(c.id)) : c.headline.split(" · ")[0]}</p>
        </div>
        <GripVertical className="size-4 shrink-0 text-subtle/50" />
      </div>
      {badges.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1">
          {badges.filter((b) => b !== "RiseCrew registered").slice(0, 2).map((b) => (
            <Pill key={b} tone={badgeTone(b)} className="h-5 px-2 text-[10.5px]">
              {b}
            </Pill>
          ))}
        </div>
      )}
      <RegisteredMini c={c} />
      <PortfolioIcons c={c} compact />
      {row.flag && (
        <p className="mt-2 text-[11.5px] font-semibold text-ink" data-testid="card-flag">
          {row.flag}
        </p>
      )}
      <LastMove m={last} />
      <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2.5">
        <span className="flex items-center gap-1.5 text-[11.5px] text-subtle">
          {c.source === "Crustdata" ? <Database className="size-3.5 text-scout" /> : <FileUp className="size-3.5" />}
          {c.source === "Crustdata" ? "Crustdata" : c.source === "RiseCrew" ? "RiseCrew" : "Resume"}
        </span>
        <MatchPill value={c.match} />
      </div>
    </div>
  );
}

function DraggableCard({ row, onOpen, showOpening }: { row: Row; onOpen: () => void; showOpening: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: row.c.id });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={onOpen}
      className={cn("cursor-grab touch-none active:cursor-grabbing", isDragging && "opacity-30")}
      aria-label={`${row.c.name}, ${row.c.match}% match. Drag to move, click for history.`}
      data-testid={`card-${row.c.id}`}
      data-no-pan
    >
      <CardBody row={row} showOpening={showOpening} />
    </div>
  );
}

function Column({ col, items, onOpen, showOpening }: { col: (typeof COLUMNS)[number]; items: Row[]; onOpen: (id: string) => void; showOpening: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: col.id });
  return (
    <div className="flex w-[240px] shrink-0 flex-col" data-stage={col.id} data-testid={`col-${col.id}`}>
      <div className="mb-3 px-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full" style={{ background: col.color }} />
            <h2 className="text-[13.5px] font-semibold text-ink">{col.title}</h2>
            <span className="rounded-full bg-ink/6 px-1.5 text-[11.5px] font-semibold text-ink-2">{items.length}</span>
          </div>
          {col.id === "offer" && <ShieldCheck className="size-3.5 text-captain" aria-label="Needs approval" />}
        </div>
        <p className="mt-0.5 text-[11.5px] text-subtle">{col.hint}</p>
      </div>
      <div
        ref={setNodeRef}
        className={cn("flex min-h-[380px] flex-1 flex-col gap-2.5 rounded-[22px] border border-dashed p-2.5 transition-colors", isOver ? "border-brand/50 bg-brand-soft/50" : "border-line bg-cream-2/40")}
      >
        {items.map((r) => (
          <motion.div key={r.c.id} layout transition={{ type: "spring", stiffness: 500, damping: 40 }}>
            <DraggableCard row={r} onOpen={() => onOpen(r.c.id)} showOpening={showOpening} />
          </motion.div>
        ))}
        {items.length === 0 && <p className="m-auto px-4 text-center text-[12px] text-subtle/80">No one here yet</p>}
      </div>
    </div>
  );
}

function Board() {
  const router = useRouter();
  const ready = useHydrated();
  const now = useNow();
  const s = useHire();
  const run = useCurrentRun();
  const runOnBoard = run && run.found > 0 ? run : undefined;
  const [scope, setScope] = useState<"hire" | "all" | null>(null);
  const view = scope ?? (runOnBoard ? "hire" : "all");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [move, setMove] = useState<{ id: string; to: BoardStage } | null>(null);
  const [offerFor, setOfferFor] = useState<string | null>(null);
  const [companyOpen, setCompanyOpen] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [onlyVerified, setOnlyVerified] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));

  const rows: Row[] = useMemo(
    () =>
      [...CANDIDATES, ...liveCandidates(s)].map((c) => {
        const e = s.board[c.id] ?? { stage: c.stage, moves: [] };
        const a = assignmentFor(c.id, s);
        const flag = a && a.status === "sent" ? (now > a.deadlineAt ? "Overdue" : a.reminderAt ? `Reminder sent ${clockText(a.reminderAt)}` : undefined) : undefined;
        return { c, e, last: e.moves[e.moves.length - 1], flag };
      }),
    [s, now],
  );
  const list = rows.filter(
    (r) =>
      (view === "all" || !runOnBoard || runOnBoard.candidates.some((x) => x.id === r.c.id)) &&
      r.c.name.toLowerCase().includes(q.trim().toLowerCase()) &&
      (!onlyVerified || (r.e.badges ?? r.c.badges).some((b) => b.toLowerCase().includes("verified"))),
  );
  const active = rows.find((r) => r.c.id === activeId);
  const recentMoves = useMemo(
    () =>
      rows
        .flatMap((r) => r.e.moves.map((m) => ({ m, c: r.c })))
        .filter((x) => view === "all" || !runOnBoard || runOnBoard.candidates.some((y) => y.id === x.c.id))
        .sort((a, b) => b.m.at - a.m.at)
        .slice(0, 8),
    [rows, view, runOnBoard],
  );

  const isRunCandidate = (id: string) => !!run && run.candidates.some((c) => c.id === id) && stepIndex(run) >= 4;

  const requestMove = (id: string, to: BoardStage) => {
    const r = rows.find((x) => x.c.id === id);
    if (!r || r.e.stage === to) return;
    if (to === "offer") return setOfferFor(id);
    setMove({ id, to });
  };

  const onDragEnd = (e: DragEndEvent) => {
    setActiveId(null);
    const to = e.over?.id as BoardStage | undefined;
    if (to) requestMove(String(e.active.id), to);
  };

  return (
    <div className="px-4 py-6 sm:px-8">
      {ready && run && stepIndex(run) >= 2 && (
        <FlowBar
          run={run}
          className="sticky top-[4.5rem] z-20 mb-6"
          handles={["interview"]}
          onAction={() => {
            const id = interviewPick(run);
            if (id) setMove({ id, to: "interview" });
          }}
        />
      )}
      <PageHeader
        title="Hiring Board"
        sub="Every card shows who moved it and why. Click a card for its full history. Offers always ask for your approval."
        actions={
          <>
            {runOnBoard && (
              <div className="flex h-9 items-center rounded-full border border-line bg-white p-0.5 shadow-soft" role="tablist" aria-label="Board scope">
                {(["hire", "all"] as const).map((v) => (
                  <button
                    key={v}
                    role="tab"
                    aria-selected={view === v}
                    onClick={() => setScope(v)}
                    className={cn("h-8 rounded-full px-3 text-[12.5px] font-medium transition", view === v ? "bg-ink text-white" : "text-subtle hover:text-ink")}
                  >
                    {v === "hire" ? `This hire · ${runOnBoard.role}` : "All openings"}
                  </button>
                ))}
              </div>
            )}
            <label className="flex h-9 items-center gap-2 rounded-full border border-line bg-white px-3.5 shadow-soft">
              <Search className="size-3.5 text-subtle" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a candidate" className="w-32 bg-transparent text-[13px] outline-none" />
            </label>
            <label className="flex h-9 items-center gap-2 rounded-full border border-line bg-white px-3.5 text-[13px] font-medium text-ink-2 shadow-soft">
              <Switch checked={onlyVerified} onCheckedChange={setOnlyVerified} /> Verified only
            </label>
            <button type="button" className={btn.secondary} onClick={() => setCompanyOpen(true)}>
              Company
            </button>
          </>
        }
      />

      <BoardScroller stages={COLUMNS.map((c) => ({ id: c.id, title: c.title }))}>
        {!ready ? (
          <div className="flex gap-4">
            {COLUMNS.map((c) => (
              <div key={c.id} data-stage={c.id} className="w-[260px] shrink-0 space-y-2.5">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-32 rounded-2xl" />
                <Skeleton className="h-32 rounded-2xl" />
              </div>
            ))}
          </div>
        ) : (
          <DndContext sensors={sensors} onDragStart={(e: DragStartEvent) => setActiveId(String(e.active.id))} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}>
            <div className="flex gap-4">
              {COLUMNS.map((col) => (
                <Column
                  key={col.id}
                  col={col}
                  showOpening={view === "all"}
                  onOpen={setOpen}
                  items={list.filter((r) => columnOf(r.e.stage) === col.id).sort((a, b) => (b.last?.at ?? 0) - (a.last?.at ?? 0) || b.c.match - a.c.match)}
                />
              ))}
            </div>
            <DragOverlay dropAnimation={{ duration: 200, easing: "cubic-bezier(0.22,1,0.36,1)" }}>{active ? <CardBody row={active} dragging showOpening={view === "all"} /> : null}</DragOverlay>
          </DndContext>
        )}
      </BoardScroller>

      {ready && (
        <Card className="mt-4" data-testid="move-history">
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <History className="size-4" /> Move history
              </span>
            }
            sub={view === "hire" && runOnBoard ? `Latest moves for ${runOnBoard.title}` : "Latest moves across all openings"}
          />
          <ol className="mt-3 divide-y divide-line border-t border-line">
            {recentMoves.map(({ m, c }, i) => (
              <li key={`${c.id}-${m.at}-${i}`} className="flex items-center gap-3 px-5 py-2.5 text-[13px]">
                <ActorAvatar by={m.by} size="sm" />
                <span className="min-w-0 flex-1 truncate text-ink-2">
                  <b className="font-semibold text-ink">{actorName(m.by)}</b> moved <b className="font-semibold text-ink">{c.name}</b>{" "}
                  {m.from ? `${STAGE_TITLE[m.from]} → ${STAGE_TITLE[m.to]}` : `to ${STAGE_TITLE[m.to]}`} <span className="text-subtle">· {m.reason}</span>
                </span>
                <Ago at={m.at} className="shrink-0 text-[11.5px] text-subtle" />
              </li>
            ))}
          </ol>
        </Card>
      )}

      <CardSheet
        id={open}
        rows={rows}
        onClose={() => setOpen(null)}
        onMove={(id, to) => {
          setOpen(null);
          requestMove(id, to);
        }}
      />

      <MoveDialog
        move={move}
        name={rows.find((r) => r.c.id === move?.id)?.c.name ?? ""}
        onClose={() => setMove(null)}
        onConfirm={(reason) => {
          if (!move) return;
          const c = rows.find((r) => r.c.id === move.id)?.c;
          moveCard(move.id, move.to, reason);
          toast.success(`${c?.name} moved to ${STAGE_TITLE[move.to]}`, { description: `By you · ${reason}` });
          setMove(null);
        }}
      />

      {companyOpen && <CompanyDialog open={companyOpen} onOpenChange={setCompanyOpen} company={s.company} />}

      <ConfirmAction
        open={!!offerFor}
        onOpenChange={(v) => !v && setOfferFor(null)}
        title={`Prepare an offer for ${rows.find((r) => r.c.id === offerFor)?.c.name ?? "this candidate"}?`}
        description={offerFor && isRunCandidate(offerFor) ? "You review pay and start date next, then approve. Nothing is sent automatically." : "The card moves to Offer and the move is logged as yours. Nothing is sent automatically."}
        confirmLabel={offerFor && isRunCandidate(offerFor) ? "Review offer" : "Move to Offer"}
        onConfirm={() => {
          if (!offerFor) return;
          if (run && isRunCandidate(offerFor)) {
            openOffer(run.id, offerFor);
            router.push(`/app/offer?run=${run.id}`);
          } else {
            moveCard(offerFor, "offer", "Offer approved by you");
          }
          setOfferFor(null);
        }}
      />
    </div>
  );
}

function CardSheet({ id, rows, onClose, onMove }: { id: string | null; rows: Row[]; onClose: () => void; onMove: (id: string, to: BoardStage) => void }) {
  const row = rows.find((r) => r.c.id === id);
  return (
    <Sheet open={!!row} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-[440px]!">
        {row && (
          <>
            <SheetHeader className="border-b border-line p-5 pr-12">
              <div className="flex items-center gap-3">
                <PersonAvatar initials={row.c.initials} hue={row.c.hue} size={44} />
                <div className="min-w-0">
                  <SheetTitle className="text-[17px] font-semibold tracking-tight text-ink">{row.c.name}</SheetTitle>
                  <SheetDescription className="text-[12.5px] text-subtle">
                    {openingTitle(openingOf(row.c.id))} · now in <b className="font-semibold text-ink">{STAGE_TITLE[row.e.stage]}</b>
                  </SheetDescription>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <MatchPill value={row.c.match} />
                {(row.e.badges ?? row.c.badges).map((b) => (
                  <Pill key={b} tone={badgeTone(b)}>
                    {b}
                  </Pill>
                ))}
              </div>
            </SheetHeader>
            <div className="min-h-0 flex-1 overflow-y-auto p-5 scrollbar-thin" data-testid="card-history">
              <p className="mb-3 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-subtle">How this card moved</p>
              <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[13px] before:top-2 before:w-px before:bg-line">
                {[...row.e.moves].reverse().map((m, i) => (
                  <li key={`${m.at}-${i}`} className="relative flex gap-3">
                    <ActorAvatar by={m.by} size="sm" className="ring-4 ring-white" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] text-ink-2">
                        <b className="font-semibold text-ink">{actorName(m.by)}</b> {m.from ? `moved ${STAGE_TITLE[m.from]} → ${STAGE_TITLE[m.to]}` : `added to ${STAGE_TITLE[m.to]}`}
                      </p>
                      <p className="mt-0.5 text-[12.5px] text-subtle">{m.reason}</p>
                    </div>
                    <Ago at={m.at} className="shrink-0 text-[11.5px] text-subtle" />
                  </li>
                ))}
              </ol>
              <BoardActions c={row.c} />
              <p className="mb-2 mt-6 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-subtle">Move to</p>
              <div className="flex flex-wrap gap-1.5">
                {COLUMNS.filter((c) => c.id !== row.e.stage).map((c) => (
                  <button key={c.id} onClick={() => onMove(row.c.id, c.id)} className={cn(btn.secondary, btn.sm)}>
                    <span className="size-2 rounded-full" style={{ background: c.color }} /> {c.title}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-end border-t border-line bg-cream/50 p-4">
              <Link href={`/app/candidates/${row.c.id}`} className={btn.secondary}>
                Open full profile <ArrowRight className="size-4" />
              </Link>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function MoveDialog({ move, name, onClose, onConfirm }: { move: { id: string; to: BoardStage } | null; name: string; onClose: () => void; onConfirm: (reason: string) => void }) {
  return (
    <Dialog open={!!move} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md! rounded-3xl p-6">
        {move && <MoveForm key={`${move.id}-${move.to}`} move={move} name={name} onClose={onClose} onConfirm={onConfirm} />}
      </DialogContent>
    </Dialog>
  );
}

function MoveForm({ move, name, onClose, onConfirm }: { move: { id: string; to: BoardStage }; name: string; onClose: () => void; onConfirm: (reason: string) => void }) {
  const reasons = REASONS[columnOf(move.to)];
  const [reason, setReason] = useState(reasons[0]);
  const [note, setNote] = useState("");
  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-lg font-semibold tracking-tight">
          Move {name} to {STAGE_TITLE[move.to]}
        </DialogTitle>
        <DialogDescription>The reason is saved on the card and in the move history.</DialogDescription>
      </DialogHeader>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Reason">
        {reasons.map((r) => (
          <button
            key={r}
            role="radio"
            aria-checked={reason === r}
            onClick={() => setReason(r)}
            className={cn("h-8 rounded-full border px-3 text-[12.5px] font-medium transition", reason === r ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-2 hover:bg-cream")}
          >
            {r}
          </button>
        ))}
      </div>
      <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note (optional)" className="min-h-16 rounded-xl bg-cream/60" />
      <div className="flex justify-end gap-2 pt-1">
        <button className={btn.ghost} onClick={onClose}>
          Cancel
        </button>
        <button className={btn.primary} onClick={() => onConfirm(note.trim() ? `${reason}. ${note.trim()}` : reason)} data-testid="confirm-move">
          Move to {STAGE_TITLE[move.to]}
        </button>
      </div>
    </>
  );
}
