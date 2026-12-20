"use client";

import { Loader2 } from "lucide-react";

import { listingStatusOptions } from "@/components/dashboard/listingForm";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const DOT: Record<string, string> = {
  active: "bg-emerald-500",
  pending: "bg-amber-500",
  sold: "bg-blue-500",
  rented: "bg-cyan-500",
  archived: "bg-slate-400",
};

export function StatusDot({ status }: { status: string }) {
  return <span className={cn("inline-block size-1.5 shrink-0 rounded-full", DOT[status] ?? "bg-slate-400")} />;
}

export function ListingStatusSelect({
  status,
  isStaff,
  loading,
  onChange,
  className,
}: {
  status: string;
  isStaff?: boolean;
  loading?: boolean;
  onChange: (status: string) => void;
  className?: string;
}) {
  return (
    <Select value={status} onValueChange={onChange} disabled={loading}>
      <SelectTrigger size="sm" className={cn("w-36", className)} data-no-row-click>
        {loading ? <Loader2 className="size-3.5 animate-spin" /> : null}
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {listingStatusOptions(isStaff, status).map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            <span className="inline-flex items-center gap-1.5">
              <StatusDot status={opt.value} />
              {opt.label}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
