import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  tone?: "default" | "success" | "warning" | "info" | "danger";
  className?: string;
}) {
  const toneClass = {
    default: "bg-slate-100 text-slate-600",
    success: "bg-emerald-50 text-emerald-600",
    warning: "bg-amber-50 text-amber-600",
    info: "bg-blue-50 text-blue-600",
    danger: "bg-red-50 text-red-600",
  }[tone];
  return (
    <div className={cn("flex items-start gap-3 rounded-lg border bg-card px-3 py-2.5 shadow-xs", className)}>
      {Icon ? (
        <span className={cn("mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md", toneClass)}>
          <Icon className="size-4" />
        </span>
      ) : null}
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="text-lg font-semibold leading-tight tabular-nums">{value}</p>
        {hint ? <p className="truncate text-[11px] text-muted-foreground">{hint}</p> : null}
      </div>
    </div>
  );
}
