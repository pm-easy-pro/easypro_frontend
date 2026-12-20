"use client";

import { Check, Loader2, Sparkles } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { PaymentInstructions } from "@/components/billing/PaymentInstructions";
import { ConfirmButton } from "@/components/erp/ConfirmButton";
import { DataTable, type Column } from "@/components/erp/DataTable";
import { Meter } from "@/components/erp/Meter";
import { PageHeader } from "@/components/erp/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import {
  buyCreditPack,
  cancelMyOrder,
  cancelSubscription,
  fetchMyOrders,
  fetchMySubscription,
  fetchPromotionProducts,
  fetchSubscriptionPackages,
  subscribeToPackage,
} from "@/lib/api";
import { formatMnt, PLAN_COMPARE_ROWS } from "@/lib/pricing";
import { apiErrorMessage, cn } from "@/lib/utils";
import type {
  BillingOrder,
  OrderResult,
  PaymentInstructions as PI,
  PlanUsage,
  PromotionProduct,
  Subscription,
  SubscriptionPackage,
} from "@/types";

type Period = "monthly" | "yearly";

const fmtDate = (v: string) => new Date(v).toLocaleDateString("mn-MN");

const ORDER_STATUS_VARIANT: Record<string, "success" | "warning" | "muted"> = {
  paid: "success",
  pending: "warning",
  cancelled: "muted",
};

export default function DashboardSubscriptionPage() {
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [plan, setPlan] = useState<PlanUsage | null>(null);
  const [payment, setPayment] = useState<PI | null>(null);
  const [pendingOrders, setPendingOrders] = useState<BillingOrder[]>([]);
  const [orders, setOrders] = useState<BillingOrder[]>([]);
  const [packs, setPacks] = useState<PromotionProduct[]>([]);
  const [agentType, setAgentType] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>("monthly");
  const [lastResult, setLastResult] = useState<OrderResult | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [subData, orderData, products] = await Promise.all([
        fetchMySubscription(),
        fetchMyOrders(),
        fetchPromotionProducts(),
      ]);
      setSubscription(subData.subscription);
      setPlan(subData.plan);
      setPayment(subData.payment);
      setPendingOrders(subData.pending_orders);
      setAgentType(subData.agent_type);
      setOrders(orderData.results);
      setPacks(products.filter((p) => p.quantity > 1));
      setPackages(await fetchSubscriptionPackages(subData.agent_type));
    } catch {
      toast.error("Захиалгын мэдээлэл ачаалахад алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubscribe = async (pkg: SubscriptionPackage) => {
    setBusy(`pkg-${pkg.id}`);
    try {
      const result = await subscribeToPackage(pkg.id, period);
      toast.success(result.message || "Захиалга үүслээ");
      setLastResult(result.order ? result : null);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const handleBuyPack = async (pack: PromotionProduct) => {
    setBusy(`pack-${pack.id}`);
    try {
      const result = await buyCreditPack(pack.code);
      setLastResult(result);
      toast.success("Төлбөрийн захиалга үүслээ");
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const handleCancelOrder = async (order: BillingOrder) => {
    try {
      await cancelMyOrder(order.id);
      toast.success("Захиалга цуцлагдлаа");
      if (lastResult?.order?.id === order.id) setLastResult(null);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const handleCancelSubscription = async () => {
    try {
      const result = await cancelSubscription();
      toast.success(result.message);
      await load();
    } catch {
      toast.error("Цуцлахад алдаа гарлаа");
    }
  };

  const isOrg = agentType === "organization";
  const hasYearly = packages.some((p) => p.price_yearly);
  const visiblePackages = packages.filter(
    (p) => period === "monthly" || p.price_yearly || Number(p.price) === 0,
  );

  // Хүлээгдэж буй бүх захиалга (багц + сурталчилгаа), сүүлд үүсгэсэн нь эхэнд.
  const pending = [
    ...(lastResult?.order && lastResult.order.status === "pending" ? [lastResult.order] : []),
    ...pendingOrders,
    ...orders.filter((o) => o.status === "pending" && o.order_type === "promotion"),
  ].filter((o, i, arr) => arr.findIndex((x) => x.id === o.id) === i);

  const orderColumns: Column<BillingOrder>[] = [
    {
      key: "ref",
      header: "Код",
      className: "font-mono text-xs",
      cell: (r) => r.reference,
    },
    {
      key: "desc",
      header: "Тайлбар",
      className: "max-w-72 truncate",
      cell: (r) => r.description || r.package_name || r.product_name,
    },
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
        <Badge variant={ORDER_STATUS_VARIANT[r.status] ?? "muted"}>{r.status_display}</Badge>
      ),
    },
    {
      key: "created",
      header: "Огноо",
      className: "tabular-nums",
      cell: (r) => fmtDate(r.created_at),
    },
  ];

  const credit = (kind: "bump" | "featured" | "vip") => plan?.credits[kind];

  return (
    <div className="space-y-3">
      <PageHeader
        title="Багц ба төлбөр"
        description={`${isOrg ? "Байгууллагын" : "Агентийн"} багц, хязгаар, сурталчилгааны эрх`}
      />

      {/* Одоогийн багц ба хэрэглээ */}
      {loading && !plan ? (
        <Skeleton className="h-32 w-full" />
      ) : plan ? (
        <Card className={cn(plan.is_paid && "border-primary/40")}>
          <CardContent className="flex flex-wrap items-start gap-4 py-3">
            <div className="min-w-48 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-base font-semibold">{plan.plan_name}</p>
                <Badge variant={plan.is_paid ? "success" : "muted"}>
                  {plan.is_paid ? "Идэвхтэй" : "Үнэгүй"}
                </Badge>
              </div>
              {subscription ? (
                <p className="text-xs text-muted-foreground">
                  {subscription.billing_period === "yearly" ? "Жилээр" : "Сараар"} ·{" "}
                  {fmtDate(subscription.expires_at)} хүртэл · {subscription.days_remaining} хоног үлдсэн
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Төлбөртэй багц аваад илүү олон зар, сэргээх, Онцгой эрх аваарай.
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Зар {plan.listing_duration_days} хоног · {plan.max_images} зураг/зар
                {plan.allow_video ? " · видео, 360°" : ""}
              </p>
            </div>
            <div className="grid min-w-64 flex-[2] gap-2 sm:grid-cols-2">
              <Meter label="Идэвхтэй зар" used={plan.active_listings} max={plan.max_listings} />
              {isOrg || plan.seats > 1 ? (
                <Meter label="Хэрэглэгч (seat)" used={plan.seats_used} max={plan.seats} />
              ) : null}
              {(["bump", "featured", "vip"] as const).map((k) => {
                const c = credit(k);
                if (!c || (c.monthly === 0 && c.purchased === 0)) return null;
                const label = { bump: "Сэргээх", featured: "Онцгой", vip: "VIP" }[k];
                return (
                  <Meter
                    key={k}
                    label={`${label} (энэ сар)${c.purchased ? ` · +${c.purchased} кредит` : ""}`}
                    used={c.used}
                    max={Math.max(c.monthly, c.used)}
                    barClassName="bg-amber-400"
                  />
                );
              })}
            </div>
            {subscription ? (
              <ConfirmButton
                title="Багц цуцлах"
                description="Цуцалбал Free багц руу шилжинэ. Хязгаараас илүү зарууд хэвээр үлдэх ч шинэ зар нэмэх боломжгүй болно."
                confirmLabel="Цуцлах"
                destructive
                onConfirm={handleCancelSubscription}
              >
                <Button size="sm" variant="outline" className="text-destructive">
                  Багц цуцлах
                </Button>
              </ConfirmButton>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {/* Хүлээгдэж буй төлбөр */}
      {pending.length > 0 ? (
        <Card className="border-amber-300">
          <CardHeader>
            <CardTitle>Төлбөр хүлээгдэж байна</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 pt-2 md:grid-cols-2">
            {pending.map((o) => (
              <div key={o.id} className="space-y-1.5">
                <PaymentInstructions order={o} payment={payment} />
                <div className="flex justify-end">
                  <ConfirmButton
                    title="Захиалга цуцлах"
                    description={`${o.reference} захиалгыг цуцлах уу?`}
                    confirmLabel="Цуцлах"
                    destructive
                    onConfirm={() => handleCancelOrder(o)}
                  >
                    <Button size="xs" variant="ghost" className="text-muted-foreground">
                      Захиалга цуцлах
                    </Button>
                  </ConfirmButton>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Багц сонгох */}
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">{subscription ? "Багц солих" : "Багц сонгох"}</h2>
          {hasYearly ? (
            <div className="inline-flex rounded-md border bg-card p-0.5 text-xs">
              {(["monthly", "yearly"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={cn(
                    "rounded px-2.5 py-1 font-medium",
                    period === p ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                  )}
                >
                  {p === "monthly" ? "Сараар" : "Жилээр (2 сар үнэгүй)"}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        {loading && packages.length === 0 ? (
          <div className="grid gap-2 md:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-72" />
            ))}
          </div>
        ) : visiblePackages.length === 0 ? (
          <p className="rounded-lg border border-dashed bg-card px-3 py-6 text-center text-sm text-muted-foreground">
            Одоогоор сонгох багц алга.
          </p>
        ) : (
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
            {visiblePackages.map((pkg) => {
              const isFree = Number(pkg.price) === 0;
              const isCurrent = subscription
                ? subscription.package.id === pkg.id
                : isFree && plan?.plan_slug === pkg.slug;
              const price = period === "yearly" && pkg.price_yearly ? pkg.price_yearly : pkg.price;
              return (
                <Card
                  key={pkg.id}
                  className={cn(
                    "flex flex-col",
                    isCurrent && "border-primary ring-1 ring-primary",
                    pkg.is_popular && !isCurrent && "border-amber-300",
                  )}
                >
                  <CardHeader className="flex-col items-stretch gap-1 border-b-0 pb-1">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle>{pkg.name}</CardTitle>
                      {pkg.is_popular ? (
                        <Badge variant="warning">
                          <Sparkles className="size-3" /> Түгээмэл
                        </Badge>
                      ) : null}
                    </div>
                    <p>
                      <span className="text-xl font-bold text-primary tabular-nums">
                        {formatMnt(price)}
                      </span>
                      {!isFree ? (
                        <span className="ml-1 text-xs text-muted-foreground">
                          / {period === "yearly" ? "жил" : "сар"}
                        </span>
                      ) : null}
                    </p>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col gap-2 pt-0">
                    {pkg.description ? (
                      <p className="text-xs text-muted-foreground">{pkg.description}</p>
                    ) : null}
                    <dl className="flex-1 space-y-1 text-xs">
                      {PLAN_COMPARE_ROWS.map((row) => (
                        <div key={row.label} className="flex justify-between gap-2">
                          <dt className="text-muted-foreground">{row.label}</dt>
                          <dd className="text-right font-medium">{row.value(pkg)}</dd>
                        </div>
                      ))}
                      {pkg.xml_import ? (
                        <div className="flex items-center gap-1.5 pt-1">
                          <Check className="size-3.5 text-emerald-600" /> XML импорт, фирмийн хуудас
                        </div>
                      ) : null}
                    </dl>
                    {isCurrent ? (
                      <Button size="sm" variant="secondary" disabled>
                        Одоогийн багц
                      </Button>
                    ) : isFree && !subscription ? null : (
                      <ConfirmButton
                        title={isFree ? "Free багц руу шилжих" : "Багц захиалах"}
                        description={
                          isFree
                            ? "Одоогийн төлбөртэй багц цуцлагдана."
                            : `«${pkg.name}» багц — ${formatMnt(price)} / ${
                                period === "yearly" ? "жил" : "сар"
                              }. Төлбөрийн захиалга үүсч, төлбөр орсны дараа багц идэвхжинэ.`
                        }
                        onConfirm={() => handleSubscribe(pkg)}
                      >
                        <Button
                          size="sm"
                          variant={pkg.is_popular ? "default" : "outline"}
                          disabled={busy !== null}
                        >
                          {busy === `pkg-${pkg.id}` ? <Loader2 className="animate-spin" /> : null}
                          {isFree ? "Free руу шилжих" : "Сонгох"}
                        </Button>
                      </ConfirmButton>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Кредит багц */}
      {packs.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Сурталчилгааны кредит</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2 pt-2">
            {packs.map((pack) => (
              <div
                key={pack.id}
                className="flex min-w-64 flex-1 items-center justify-between gap-3 rounded-lg border p-3"
              >
                <div>
                  <p className="text-sm font-medium">{pack.name}</p>
                  <p className="text-xs text-muted-foreground">{pack.description}</p>
                </div>
                <ConfirmButton
                  title="Кредит худалдах"
                  description={`${pack.name} — ${formatMnt(pack.price)}. Төлбөр орсны дараа кредит нэмэгдэнэ.`}
                  onConfirm={() => handleBuyPack(pack)}
                >
                  <Button size="sm" variant="outline" disabled={busy !== null}>
                    {busy === `pack-${pack.id}` ? <Loader2 className="animate-spin" /> : null}
                    {formatMnt(pack.price)}
                  </Button>
                </ConfirmButton>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <div>
        <h2 className="mb-2 text-sm font-semibold">Төлбөрийн түүх</h2>
        <DataTable
          columns={orderColumns}
          rows={orders}
          rowKey={(r) => r.id}
          loading={loading}
          emptyText="Төлбөрийн түүх байхгүй"
        />
      </div>
    </div>
  );
}
