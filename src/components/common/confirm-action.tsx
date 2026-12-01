"use client";

import { ShieldCheck } from "lucide-react";
import { useState, type ReactElement } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/**
 * Safety gate. Every important action goes through this dialog so the owner
 * confirms it on purpose.
 */
export function ConfirmAction({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  tone = "default",
  askReason,
  onConfirm,
  details,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: "default" | "danger";
  askReason?: boolean;
  onConfirm: (reason?: string) => void;
  details?: ReactElement;
}) {
  const [reason, setReason] = useState("");
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md! rounded-3xl p-6">
        <AlertDialogHeader className="items-start text-left">
          <span className={cn("mb-1 grid size-10 place-items-center rounded-2xl", tone === "danger" ? "bg-bad/10 text-bad" : "bg-brand-soft text-brand")}>
            <ShieldCheck className="size-5" />
          </span>
          <AlertDialogTitle className="text-lg font-semibold tracking-tight">{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-[13.5px] leading-relaxed text-subtle">{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {details}
        {askReason && (
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Optional: tell Captain why, so the crew can learn"
            className="min-h-20 rounded-xl bg-cream/60"
          />
        )}
        <AlertDialogFooter className="-mx-6 -mb-6 mt-2 rounded-b-3xl border-t border-line bg-cream/60 px-6 py-4">
          <AlertDialogCancel className="h-9 rounded-full px-4">Cancel</AlertDialogCancel>
          <Button
            className={cn("h-9 rounded-full px-4", tone === "danger" && "bg-bad text-white hover:bg-bad/90")}
            onClick={() => {
              onConfirm(reason || undefined);
              setReason("");
              onOpenChange(false);
            }}
          >
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
