"use client";

import { Banknote, Check, Clock, RefreshCw, Users, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { ConfirmButton } from "@/components/erp/ConfirmButton";
import { DataTable, type Column } from "@/components/erp/DataTable";
import { FilterSelect } from "@/components/erp/FilterSelect";
import { PageHeader } from "@/components/erp/PageHeader";
import { SearchInput } from "@/components/erp/SearchInput";
import { StatCard } from "@/components/erp/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import {
  cancelManageOrder,
  confirmOrder,
  fetchManageOrders,
  fetchOrdersSummary,
  type OrdersSummary,
} from "@/lib/api";
import { formatMnt } from "@/lib/pricing";
import { apiErrorMessage } from "@/lib/utils";
import type { BillingOrder } from "@/types";

const PAGE_SIZE = 25;

const STATUS_OPTIONS = [
  { value: "pending", label: "Төлбөр хүлээгдэж буй" },
  { value: "paid", label: "Төлөгдсөн" },
  { value: "cancelled", label: "Цуцлагдсан" },
];
const TYPE_OPTIONS = [
  { value: "subscription", label: "Багц" },
  { value: "promotion", label: "Зар сурталчилгаа" },
];
const STATUS_VARIANT: Record<string, "success" | "warning" | "muted"> = {
  paid: "success",
  pending: "warning",
  cancelled: "muted",
};

const fmtDateTime = (v: string) =>
  new Date(v).toLocaleString("mn-MN", { dateStyle: "short", timeStyle: "short" });

/** Staff: дансаар орсон төлбөрийг баталгаажуулж багц/сурталчилгааг идэвхжүүлнэ. */
export default function DashboardOrdersPage() {
  const [rows, setRows] = useState<BillingOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<string | undefined>("pending");
  const [orderType, setOrderType] = useState<string>();
  const [search, setSearch] = useState("");
  const [summary, setSummary] = useState<OrdersSummary | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [data, sum] = await Promise.all([
        fetchManageOrders({
          page,
          page_size: PAGE_SIZE,
          status,
          order_type: orderType,
          search: search || undefined,
        }),
        fetchOrdersSummary(),
      ]);
      setRows(data.results);
      setTotal(data.count);
      setSummary(sum);
    } catch {
      toast.error("Төлбөрүүд ачаалахад алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  }, [page, status, orderType, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (order: BillingOrder, action: "confirm" | "cancel") => {
    setBusyId(order.id);
    try {
      if (action === "confirm") {
        await confirmOrder(order.id);
        toast.success(`${order.reference} баталгаажиж, идэвхжлээ`);
      } else {
        await cancelManageOrder(order.id);
        toast.success(`${order.reference} цуцлагдлаа`);
      }
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const columns: Column<BillingOrder>[] = [
    { key: "ref", header: "Код", className: "font-mono text-xs", cell: (r) => r.reference },
    {
      key: "who",
      header: "Захиалагч",
      cell: (r) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{r.agent_name || r.user_name}</p>
          <p className="text-[11px] text-muted-foreground tabular-nums">{r.user_phone || "—"}</p>
        </div>
      ),
    },
    {
      key: "desc",
      header: "Юу",
      className: "max-w-80",
      cell: (r) => (
        <div className="min-w-0">
          <Badge variant="muted">{r.order_type_display}</Badge>{" "}
          <span className="text-[13px]">{r.description || r.package_name || r.product_name}</span>
        </div>
      ),
    },
    {
      key: "amount",
      header: "Дүн",
      align: "right",
      className: "tabular-nums font-semibold",
      cell: (r) => formatMnt(r.amount),
    },
    {
      key: "status",
      header: "Төлөв",
      cell: (r) => <Badge variant={STATUS_VARIANT[r.status] ?? "muted"}>{r.status_display}</Badge>,
    },
    {
      key: "created",
      header: "Үүссэн",
      className: "tabular-nums text-muted-foreground text-xs",
      cell: (r) => fmtDateTime(r.created_at),
    },
    {
      key: "actions",
      header: "",
      className: "w-px whitespace-nowrap",
      cell: (r) =>
        r.status === "pending" ? (
          <div className="flex justify-end gap-1">
            <ConfirmButton
              title="Төлбөр баталгаажуулах"
              description={`${r.reference} · ${formatMnt(r.amount)} дансанд орсныг шалгасан уу? Баталгаажуулмагц ${
                r.order_type === "subscription" ? "багц" : "сурталчилгаа"
              } шууд идэвхжинэ.`}
              confirmLabel="Төлбөр орсон"
              onConfirm={() => act(r, "confirm")}
            >
              <Button size="xs" disabled={busyId === r.id}>
                <Check /> Төлбөр орсон
              </Button>
            </ConfirmButton>
            <ConfirmButton
              title="Захиалга цуцлах"
              description={`${r.reference} захиалгыг цуцлах уу?`}
              confirmLabel="Цуцлах"
              destructive
              onConfirm={() => act(r, "cancel")}
            >
              <Button size="xs" variant="ghost" disabled={busyId === r.id} aria-label="Цуцлах">
                <X />
              </Button>
            </ConfirmButton>
          </div>
        ) : r.paid_at ? (
          <span className="text-[11px] text-muted-foreground">{fmtDateTime(r.paid_at)}</span>
        ) : null,
    },
  ];

  return (
    <div className="space-y-3">
      <PageHeader
        title="Төлбөрүүд"
        description="Дансаар шилжүүлсэн төлбөрийг гүйлгээний утга (код)-аар тулгаж баталгаажуулна"
      />

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Хүлээгдэж буй"
          value={summary?.pending_count ?? "—"}
          hint={summary ? formatMnt(summary.pending_amount) : undefined}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Энэ сарын орлого"
          value={summary ? formatMnt(summary.paid_this_month) : "—"}
          icon={Banknote}
          tone="success"
        />
        <StatCard
          label="Нийт орлого"
          value={summary ? formatMnt(summary.paid_total) : "—"}
          icon={Banknote}
        />
        <StatCard
          label="Идэвхтэй багц"
          value={summary?.active_subscriptions.reduce((s, x) => s + x.count, 0) ?? "—"}
          hint={summary?.active_subscriptions
            .map((x) => `${x.package__name}: ${x.count}`)
            .join(" · ")}
          icon={Users}
          tone="info"
        />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={loading}
        emptyText="Захиалга алга"
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
        onPageChange={setPage}
        toolbar={
          <>
            <SearchInput
              value={search}
              onSearch={(v) => {
                setPage(1);
                setSearch(v);
              }}
              placeholder="Код, утас..."
            />
            <FilterSelect
              placeholder="Төлөв"
              value={status}
              onChange={(v) => {
                setPage(1);
                setStatus(v);
              }}
              options={STATUS_OPTIONS}
            />
            <FilterSelect
              placeholder="Төрөл"
              value={orderType}
              onChange={(v) => {
                setPage(1);
                setOrderType(v);
              }}
              options={TYPE_OPTIONS}
            />
            <Button
              variant="ghost"
              size="icon-sm"
              className="ml-auto"
              onClick={() => void load()}
              aria-label="Шинэчлэх"
            >
              <RefreshCw className={loading ? "animate-spin" : undefined} />
            </Button>
          </>
        }
      />
    </div>
  );
}
