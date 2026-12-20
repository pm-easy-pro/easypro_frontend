"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Banknote, CalendarClock, Clock, Loader2, UserPlus, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { DataTable, type Column } from "@/components/erp/DataTable";
import { Field } from "@/components/erp/Field";
import { PageHeader } from "@/components/erp/PageHeader";
import { StatCard } from "@/components/erp/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { assignPackage, fetchAgents, fetchPackageReport, type PackageReport } from "@/lib/api";
import { formatMnt, PLAN_COMPARE_ROWS } from "@/lib/pricing";
import { apiErrorMessage, cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { portalPath, usePortal } from "@/providers/PortalProvider";
import type { Agent, BillingOrder } from "@/types";

type Subscriber = PackageReport["subscribers"][number];

const fmtDate = (v: string) => new Date(v).toLocaleDateString("mn-MN");
const MONTH_LABEL = (m: string) => `${Number(m.slice(5))}-р сар`;

/** Staff: нэг багцын тайлан — идэвхтэй захиалагчид, орлого, сарын динамик, гараар оноох. */
export default function PackageReportPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const portal = usePortal();
  const [report, setReport] = useState<PackageReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [assignOpen, setAssignOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setReport(await fetchPackageReport(id));
    } catch {
      toast.error("Тайлан ачаалахад алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (user?.is_staff) void load();
  }, [load, user]);

  if (user && !user.is_staff) {
    return <p className="text-sm text-muted-foreground">Зөвхөн админ харна.</p>;
  }

  const pkg = report?.package;
  const s = report?.stats;
  const maxRevenue = Math.max(1, ...(report?.months.map((m) => Number(m.revenue)) ?? [1]));

  const subscriberColumns: Column<Subscriber>[] = [
    {
      key: "name",
      header: "Захиалагч",
      cell: (r) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{r.agent_name}</p>
          <p className="text-[11px] text-muted-foreground tabular-nums">{r.phone || "—"}</p>
        </div>
      ),
    },
    {
      key: "period",
      header: "Төлбөр",
      cell: (r) => (
        <Badge variant={r.billing_period === "yearly" ? "info" : "muted"}>
          {r.billing_period === "yearly" ? "Жилээр" : "Сараар"}
        </Badge>
      ),
    },
    {
      key: "listings",
      header: "Идэвхтэй зар",
      align: "right",
      className: "tabular-nums",
      cell: (r) => `${r.active_listings} / ${pkg?.max_listings ?? "—"}`,
    },
    { key: "start", header: "Эхэлсэн", className: "tabular-nums", cell: (r) => fmtDate(r.started_at) },
    {
      key: "end",
      header: "Дуусах",
      className: "tabular-nums",
      cell: (r) => (
        <span className={cn(r.days_remaining <= 7 && "font-medium text-amber-600")}>
          {fmtDate(r.expires_at)} · {r.days_remaining} хоног
        </span>
      ),
    },
  ];

  const orderColumns: Column<BillingOrder>[] = [
    { key: "ref", header: "Код", className: "font-mono text-xs", cell: (r) => r.reference },
    { key: "who", header: "Захиалагч", cell: (r) => r.agent_name || r.user_name },
    { key: "pm", header: "Арга", cell: (r) => r.payment_method_display },
    {
      key: "amount",
      header: "Дүн",
      align: "right",
      className: "tabular-nums font-medium",
      cell: (r) => formatMnt(r.amount),
    },
    {
      key: "status",
      header: "Төлөв",
      cell: (r) => (
        <Badge variant={r.status === "paid" ? "success" : r.status === "pending" ? "warning" : "muted"}>
          {r.status_display}
        </Badge>
      ),
    },
    { key: "date", header: "Огноо", className: "tabular-nums text-xs", cell: (r) => fmtDate(r.created_at) },
  ];

  return (
    <div className="space-y-3">
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <Link
              href={portalPath(portal.basePath, "packages")}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Багцууд"
            >
              <ArrowLeft className="size-4" />
            </Link>
            {pkg ? `${pkg.name} · тайлан` : "Багцын тайлан"}
          </span>
        }
        description={
          pkg
            ? `${pkg.target_type_display} · ${formatMnt(pkg.price)}/сар${
                pkg.price_yearly ? ` · ${formatMnt(pkg.price_yearly)}/жил` : ""
              }${pkg.is_active === false ? " · идэвхгүй" : ""}`
            : undefined
        }
        actions={
          <Button size="sm" onClick={() => setAssignOpen(true)} disabled={!pkg}>
            <UserPlus /> Багц оноох
          </Button>
        }
      />

      {loading && !report ? (
        <Skeleton className="h-24 w-full" />
      ) : s ? (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Идэвхтэй захиалагч"
            value={s.active_subscribers}
            hint={`Жилээр: ${s.yearly_subscribers} · Нийт: ${s.total_subscriptions}`}
            icon={Users}
            tone="info"
          />
          <StatCard
            label="Сарын давтагдах орлого (MRR)"
            value={formatMnt(Math.round(Number(s.mrr)))}
            hint={`Энэ сар орсон: ${formatMnt(s.revenue_this_month)}`}
            icon={Banknote}
            tone="success"
          />
          <StatCard
            label="Нийт орлого"
            value={formatMnt(s.revenue_total)}
            hint={s.pending_orders ? `Хүлээгдэж буй: ${s.pending_orders} · ${formatMnt(s.pending_amount)}` : "Хүлээгдэж буй төлбөргүй"}
            icon={Clock}
          />
          <StatCard
            label="7 хоногт дуусах"
            value={s.expiring_7d}
            hint={`Цуцалсан: ${s.cancelled} · Дууссан: ${s.expired}`}
            icon={CalendarClock}
            tone={s.expiring_7d ? "warning" : "default"}
          />
        </div>
      ) : null}

      {report ? (
        <div className="grid gap-3 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Сүүлийн 6 сар</CardTitle>
            </CardHeader>
            <CardContent className="pt-3">
              <div className="flex h-40 items-end gap-3">
                {report.months.map((m) => {
                  const h = Math.round((Number(m.revenue) / maxRevenue) * 100);
                  return (
                    <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                      <span className="text-[11px] tabular-nums text-muted-foreground">
                        {Number(m.revenue) ? formatMnt(m.revenue) : ""}
                      </span>
                      <div
                        className="w-full max-w-12 rounded-t bg-primary"
                        style={{ height: `${Math.max(h, Number(m.revenue) ? 4 : 1)}%`, opacity: Number(m.revenue) ? 1 : 0.15 }}
                        title={`${m.paid_orders} төлбөр`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-1 flex gap-3 border-t pt-1">
                {report.months.map((m) => (
                  <div key={m.month} className="flex-1 text-center text-[11px] text-muted-foreground">
                    <p>{MONTH_LABEL(m.month)}</p>
                    <p className="tabular-nums">+{m.new_subscriptions} шинэ</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Багцын нөхцөл</CardTitle>
            </CardHeader>
            <CardContent className="pt-2">
              <dl className="space-y-1.5 text-xs">
                {pkg
                  ? PLAN_COMPARE_ROWS.map((row) => (
                      <div key={row.label} className="flex justify-between gap-2">
                        <dt className="text-muted-foreground">{row.label}</dt>
                        <dd className="text-right font-medium">{row.value(pkg)}</dd>
                      </div>
                    ))
                  : null}
              </dl>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <div>
        <h2 className="mb-2 text-sm font-semibold">Идэвхтэй захиалагчид</h2>
        <DataTable
          columns={subscriberColumns}
          rows={report?.subscribers ?? []}
          rowKey={(r) => r.id}
          loading={loading}
          emptyText="Энэ багцыг одоогоор хэн ч ашиглаагүй"
        />
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold">Сүүлийн төлбөрүүд</h2>
        <DataTable
          columns={orderColumns}
          rows={report?.recent_orders ?? []}
          rowKey={(r) => r.id}
          loading={loading}
          emptyText="Төлбөр алга"
        />
      </div>

      {pkg ? (
        <AssignDialog
          open={assignOpen}
          onOpenChange={setAssignOpen}
          packageId={pkg.id}
          packageName={pkg.name}
          targetType={pkg.target_type}
          hasYearly={Boolean(pkg.price_yearly)}
          onDone={() => void load()}
        />
      ) : null}
    </div>
  );
}

function AssignDialog({
  open,
  onOpenChange,
  packageId,
  packageName,
  targetType,
  hasYearly,
  onDone,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  packageId: number;
  packageName: string;
  targetType: "individual" | "organization";
  hasYearly: boolean;
  onDone: () => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Agent[]>([]);
  const [picked, setPicked] = useState<Agent | null>(null);
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      void fetchAgents({ agent_type: targetType, search: query || undefined })
        .then((d) => setResults(d.results))
        .catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(t);
  }, [open, query, targetType]);

  const submit = async () => {
    if (!picked) return;
    setSaving(true);
    try {
      const res = await assignPackage(packageId, {
        agent_id: picked.id,
        billing_period: period,
        amount: amount ? Number(amount) : undefined,
      });
      toast.success(res.message);
      onOpenChange(false);
      setPicked(null);
      setAmount("");
      onDone();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>«{packageName}» багц оноох</DialogTitle>
          <DialogDescription>
            Төлбөрийг гадуур авсан, эсвэл туршилтаар өгөх үед ашиглана. Одоогийн багц нь цуцлагдаж шинэ багц шууд идэвхжинэ.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Field label={targetType === "organization" ? "Байгууллага" : "Агент"} required>
            <Input placeholder="Нэрээр хайх..." value={query} onChange={(e) => setQuery(e.target.value)} />
          </Field>
          <div className="max-h-48 divide-y overflow-y-auto rounded-md border">
            {results.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-muted-foreground">Олдсонгүй</p>
            ) : (
              results.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setPicked(a)}
                  className={cn(
                    "flex w-full items-center justify-between px-3 py-1.5 text-left text-[13px] hover:bg-muted",
                    picked?.id === a.id && "bg-primary/10 font-medium",
                  )}
                >
                  <span className="truncate">{a.display_label}</span>
                  <span className="text-[11px] text-muted-foreground">{a.organization_name || ""}</span>
                </button>
              ))
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Хугацаа">
              <div className="inline-flex rounded-md border p-0.5 text-xs">
                {(["monthly", "yearly"] as const)
                  .filter((p) => p === "monthly" || hasYearly)
                  .map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPeriod(p)}
                      className={cn(
                        "rounded px-2.5 py-1 font-medium",
                        period === p ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                      )}
                    >
                      {p === "monthly" ? "1 сар" : "1 жил"}
                    </button>
                  ))}
              </div>
            </Field>
            <Field label="Авсан дүн (₮)" hint="Тайлангийн орлогод тооцогдоно. Үнэгүй бол хоосон.">
              <Input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Болих
            </Button>
            <Button onClick={() => void submit()} disabled={!picked || saving}>
              {saving ? <Loader2 className="animate-spin" /> : null}
              Оноох
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
