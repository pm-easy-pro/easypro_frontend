import { cn } from "@/lib/utils";

const fmt = (n: number) => n.toLocaleString("mn-MN");

export function Meter({
  label,
  used,
  max,
  barClassName,
}: {
  label: React.ReactNode;
  used: number;
  max: number;
  barClassName?: string;
}) {
  const pct = Math.min(100, Math.round((used / Math.max(max, 1)) * 100));
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="tabular-nums">
          {fmt(used)} / {fmt(max)}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full", pct >= 90 ? "bg-amber-500" : barClassName || "bg-primary")}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
