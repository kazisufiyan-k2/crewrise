"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { FolderPlus, Sparkles, User } from "lucide-react";
import { toast } from "sonner";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { Command } from "@/components/ui/command";
import { CANDIDATES } from "@/lib/mock";
import { APP_NAV } from "./nav";

export function CommandPalette({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) {
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <CommandDialog open={open} onOpenChange={setOpen} className="max-w-xl! rounded-2xl! shadow-float">
      <Command>
        <CommandInput placeholder="Search pages, candidates or actions..." />
        <CommandList className="max-h-[380px]">
          <CommandEmpty>No results. Try &ldquo;Ananya&rdquo; or &ldquo;board&rdquo;.</CommandEmpty>
          <CommandGroup heading="Go to">
            {APP_NAV.map((n) => (
              <CommandItem key={n.href} onSelect={() => go(n.href)}>
                <n.icon />
                {n.label}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Actions">
            <CommandItem onSelect={() => go("/app")}>
              <Sparkles />
              Start a new hire with Captain
              <CommandShortcut>N</CommandShortcut>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setOpen(false);
                router.push("/app/openings");
                toast("Opening dialog ready", { description: "Click New opening to create one." });
              }}
            >
              <FolderPlus />
              Create an opening
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Candidates">
            {CANDIDATES.map((c) => (
              <CommandItem key={c.id} value={`${c.name} ${c.headline}`} onSelect={() => go(`/app/candidates/${c.id}`)}>
                <User />
                {c.name}
                <span className="ml-auto text-xs text-muted-foreground">{c.match}%</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
