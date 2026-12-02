"use client";

import { FileText, Mail, MessageCircle, Pencil } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { btn } from "@/components/app/btn";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveContact } from "@/lib/hire/closing";
import { portfolioOf, waLink, type Portfolio } from "@/lib/hire/portfolio";
import { useHire } from "@/hooks/use-hire";
import type { Candidate } from "@/lib/types";

const LINK_ICON = "text-[#5b9fd6] hover:text-[#3b82c4]";

function GithubMark() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
      <path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.7 7.7 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8" />
    </svg>
  );
}

function LinkedinMark() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
      <path fill="currentColor" d="M3.6 14.5H1.2V5.4h2.4zM2.4 4.2C1.5 4.2.8 3.5.8 2.6S1.5 1 2.4 1s1.6.7 1.6 1.6-.7 1.6-1.6 1.6M14.8 14.5h-2.4V10c0-1.1 0-2.4-1.5-2.4s-1.7 1.1-1.7 2.3v4.6H6.8V5.4h2.3v1.2h.1c.3-.6 1.1-1.3 2.3-1.3 2.5 0 3 1.6 3 3.7z" />
    </svg>
  );
}

function IconLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className={`grid size-7 place-items-center rounded-lg border border-[#c5def0] bg-[#f3f9fd] ${LINK_ICON}`}>
      {children}
    </a>
  );
}

export function PortfolioIcons({ c, compact }: { c: Candidate; compact?: boolean }) {
  const saved = useHire().contacts[c.id];
  const p = portfolioOf(c, saved);
  if (!p.github && !p.linkedin && !p.cv) return null;
  return (
    <span className={compact ? "mt-2 flex gap-1" : "flex gap-1.5"} data-testid="portfolio-links">
      {p.github && (
        <IconLink href={p.github} label="GitHub">
          <GithubMark />
        </IconLink>
      )}
      {p.linkedin && (
        <IconLink href={p.linkedin} label="LinkedIn">
          <LinkedinMark />
        </IconLink>
      )}
      {p.cv && (
        <IconLink href={p.cv} label="CV">
          <FileText className="size-3.5" />
        </IconLink>
      )}
    </span>
  );
}

export function ContactBox({ c, message }: { c: Candidate; message?: string }) {
  const saved = useHire().contacts[c.id];
  const p = portfolioOf(c, saved);
  const [open, setOpen] = useState(false);
  const missing = !p.email || !p.whatsapp;
  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-soft" data-testid="contact-box">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[14px] font-semibold text-ink">Contact</p>
        <button type="button" className={btn.ghost + " " + btn.sm} onClick={() => setOpen(true)} data-testid="add-contact">
          <Pencil className="size-3.5" /> {missing ? "Add contact" : "Edit contact"}
        </button>
      </div>
      <ul className="mt-3 space-y-2 text-[13px] text-ink-2">
        <li className="flex items-center gap-2">
          <Mail className="size-3.5 text-[#5b9fd6]" />
          {p.email ? (
            <a className="font-medium text-[#2b6ea3] underline-offset-2 hover:underline" href={`mailto:${p.email}`}>
              {p.email}
            </a>
          ) : (
            "No email yet"
          )}
        </li>
        <li className="flex items-center gap-2">
          <MessageCircle className="size-3.5 text-[#5b9fd6]" />
          {p.whatsapp ? (
            <a className="font-medium text-[#2b6ea3] underline-offset-2 hover:underline" href={waLink(p.whatsapp, message || `Hi ${c.name.split(" ")[0]}, this is a note from hiring.`)} target="_blank" rel="noopener noreferrer">
              WhatsApp {p.whatsapp}
            </a>
          ) : (
            "No WhatsApp yet"
          )}
        </li>
      </ul>
      {!p.email && <AskEmailAction c={c} portfolio={p} className="mt-3" />}
      <p className="mt-3 text-[11.5px] leading-snug text-subtle">WhatsApp opens a free wa.me chat. Links open in a new tab. Contacts come from the profile or what you saved — nothing is invented.</p>
      {open && <ContactDialog key={`${c.id}-${p.email ?? ""}-${p.whatsapp ?? ""}`} open={open} onOpenChange={setOpen} candidateId={c.id} name={c.name} initial={p} />}
    </div>
  );
}

function ContactDialog({
  open,
  onOpenChange,
  candidateId,
  name,
  initial,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  candidateId: string;
  name: string;
  initial: Portfolio;
}) {
  const [email, setEmail] = useState(initial.email ?? "");
  const [whatsapp, setWhatsapp] = useState(initial.whatsapp ?? "");
  const [github, setGithub] = useState(initial.github ?? "");
  const [linkedin, setLinkedin] = useState(initial.linkedin ?? "");
  const [cv, setCv] = useState(initial.cv ?? "");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md! rounded-3xl p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold tracking-tight">Contact for {name}</DialogTitle>
          <DialogDescription>Saved on this hire. Used for the work-test email and the wa.me chat.</DialogDescription>
        </DialogHeader>
        <label className="block text-[12px] font-medium text-subtle">
          Email
          <Input value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 h-9 rounded-xl" placeholder="name@email.com" />
        </label>
        <label className="block text-[12px] font-medium text-subtle">
          WhatsApp number
          <Input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="mt-1 h-9 rounded-xl" placeholder="10-digit mobile" />
        </label>
        <label className="block text-[12px] font-medium text-subtle">
          GitHub
          <Input value={github} onChange={(e) => setGithub(e.target.value)} className="mt-1 h-9 rounded-xl" placeholder="https://github.com/…" />
        </label>
        <label className="block text-[12px] font-medium text-subtle">
          LinkedIn
          <Input value={linkedin} onChange={(e) => setLinkedin(e.target.value)} className="mt-1 h-9 rounded-xl" placeholder="https://www.linkedin.com/in/…" />
        </label>
        <label className="block text-[12px] font-medium text-subtle">
          CV link
          <Input value={cv} onChange={(e) => setCv(e.target.value)} className="mt-1 h-9 rounded-xl" placeholder="https://…" />
        </label>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className={btn.ghost} onClick={() => onOpenChange(false)}>
            Cancel
          </button>
          <button
            type="button"
            className={btn.primary}
            onClick={() => {
              saveContact(candidateId, { email, whatsapp, github, linkedin, cv });
              toast.success("Contact saved");
              onOpenChange(false);
            }}
          >
            Save contact
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}


export function AskEmailAction({ c, portfolio, role, className }: { c: Candidate; portfolio?: Portfolio; role?: string; className?: string }) {
  const saved = useHire().contacts[c.id];
  const p = portfolio ?? portfolioOf(c, saved);
  const [open, setOpen] = useState(false);
  const first = c.name.split(" ")[0];
  const draft = `Hi ${first}, we would like to send you a short work test${role ? ` for the ${role} role` : ""}. Could you share the best email to send it to?`;
  const copyDraft = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      toast.success("Draft copied. It was not sent.");
    } catch {
      toast.message("Copy the draft below. It is not sent automatically.");
    }
  };
  return (
    <div className={className} data-testid="ask-email">
      <button type="button" className={`${btn.secondary} ${btn.sm}`} onClick={() => setOpen(true)}>
        <Mail className="size-3.5" /> Ask {first} for email to send the work test
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md! rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight">Ask {c.name} for an email</DialogTitle>
            <DialogDescription>This is a draft only. Nothing is sent unless you copy it and share it yourself.</DialogDescription>
          </DialogHeader>
          <Textarea value={draft} readOnly className="min-h-28 rounded-xl text-[13px]" />
          <div className="flex flex-wrap justify-end gap-2 pt-1">
            {p.whatsapp && (
              <a className={btn.secondary} href={waLink(p.whatsapp, draft)} target="_blank" rel="noopener noreferrer">
                Open WhatsApp draft
              </a>
            )}
            <button type="button" className={btn.primary} onClick={() => void copyDraft()}>
              Copy draft
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
