"use client";

import { ChevronDown, IndianRupee, LayoutTemplate, MapPin } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const chip =
  "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-medium transition outline-none focus-visible:ring-4 focus-visible:ring-brand/10 data-[popup-open]:border-ink/25 data-[popup-open]:bg-cream";

/** A chip that opens a list and shows the picked value. */
export function ChipPicker({
  icon,
  label,
  value,
  placeholder,
  options,
  onChange,
  heading,
  testId,
}: {
  icon: "template" | "location" | "pay";
  label: string;
  value: string | null;
  placeholder: string;
  options: { value: string; label: string; hint?: string }[];
  onChange: (v: string) => void;
  heading: string;
  testId?: string;
}) {
  const Icon = icon === "template" ? LayoutTemplate : icon === "location" ? MapPin : IndianRupee;
  const current = options.find((o) => o.value === value);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${label}: ${current?.label ?? placeholder}`}
        data-testid={testId}
        className={cn(chip, current ? "border-ink/15 bg-cream text-ink" : "border-line bg-white text-ink-2 hover:bg-cream")}
      >
        <Icon className="size-3.5 text-subtle" />
        <span className="max-w-40 truncate">{current?.label ?? placeholder}</span>
        <ChevronDown className="size-3 text-subtle" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={6} className="w-64! rounded-2xl p-1.5 shadow-float">
        <div className="px-2 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">{heading}</div>
        <DropdownMenuRadioGroup value={value ?? ""} onValueChange={(v) => onChange(String(v))}>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value} closeOnClick className="rounded-xl py-2 pl-2.5 text-[13px]">
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium text-ink">{o.label}</span>
                {o.hint && <span className="truncate text-[11.5px] text-subtle">{o.hint}</span>}
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
