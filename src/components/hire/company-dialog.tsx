"use client";

import { useState } from "react";
import { toast } from "sonner";
import { btn } from "@/components/app/btn";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { saveCompany } from "@/lib/hire/closing";
import type { CompanyProfile } from "@/lib/hire/types";

export function CompanyDialog({ open, onOpenChange, company }: { open: boolean; onOpenChange: (v: boolean) => void; company: CompanyProfile }) {
  const [name, setName] = useState(company.name);
  const [address, setAddress] = useState(company.address);
  const [hrName, setHrName] = useState(company.hrName);
  const [logo, setLogo] = useState(company.logo);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md! rounded-3xl p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold tracking-tight">Company</DialogTitle>
          <DialogDescription>Filled once. Every email and the offer letter uses this.</DialogDescription>
        </DialogHeader>
        <label className="block text-[12px] font-medium text-subtle">
          Company name
          <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 h-9 rounded-xl" />
        </label>
        <label className="block text-[12px] font-medium text-subtle">
          Address
          <Input value={address} onChange={(e) => setAddress(e.target.value)} className="mt-1 h-9 rounded-xl" />
        </label>
        <label className="block text-[12px] font-medium text-subtle">
          HR name
          <Input value={hrName} onChange={(e) => setHrName(e.target.value)} className="mt-1 h-9 rounded-xl" />
        </label>
        <label className="block text-[12px] font-medium text-subtle">
          Logo URL
          <Input value={logo.startsWith("data:") ? "" : logo} onChange={(e) => setLogo(e.target.value)} className="mt-1 h-9 rounded-xl" placeholder="https://…" />
        </label>
        <label className="block text-[12px] font-medium text-subtle">
          Or upload a small logo
          <input
            type="file"
            accept="image/*"
            className="mt-1 block w-full text-[12.5px]"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > 150_000) {
                toast.error("Use a logo under 150 KB, or paste a URL.");
                return;
              }
              const reader = new FileReader();
              reader.onload = () => setLogo(String(reader.result || ""));
              reader.readAsDataURL(file);
            }}
          />
        </label>
        {logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" className="h-10 w-10 rounded-lg border border-line object-contain" />
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className={btn.ghost} onClick={() => onOpenChange(false)}>
            Cancel
          </button>
          <button
            type="button"
            className={btn.primary}
            onClick={() => {
              saveCompany({ name: name.trim() || "Demo Co.", address: address.trim(), hrName: hrName.trim() || "HR", logo });
              toast.success("Company saved");
              onOpenChange(false);
            }}
          >
            Save company
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
