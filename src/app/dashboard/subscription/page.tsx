"use client";

import { Check, Crown, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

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
  cancelSubscription,
  fetchMySubscription,
  fetchSubscriptionHistory,
  fetchSubscriptionPackages,
  subscribeToPackage,
} from "@/lib/api";
import { apiErrorMessage, cn } from "@/lib/utils";
import type {
  Subscription,
  SubscriptionPackage,
  SubscriptionUsage,
} from "@/types";

const formatPrice = (value: string | number) =>
  `${Number(value).toLocaleString("mn-MN")}₮`;
const fmtDate = (v: string) => new Date(v).toLocaleDateString("mn-MN");

const STATUS_VARIANT: Record<
  string,
  "success" | "info" | "muted" | "destructive"
> = {
  active: "success",
  trial: "info",
  cancelled: "muted",
  expired: "destructive",
};

export default function DashboardSubscriptionPage() {
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [usage, setUsage] = useState<SubscriptionUsage | null>(null);
  const [agentType, setAgentType] = useState("");
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState<number | null>(null);
  const [history, setHistory] = useState<Subscription[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [subData, historyData] = await Promise.all([
        fetchMySubscription(),
        fetchSubscriptionHistory(),
      ]);
      setSubscription(subData.subscription);
      setUsage(subData.usage);
      setAgentType(subData.agent_type);
      setHistory(historyData.results);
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
    setSubscribing(pkg.id);
    try {
      const result = await subscribeToPackage(pkg.id);
      toast.success(result.message);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSubscribing(null);
    }
  };

  const handleCancel = async () => {
    try {
      const result = await cancelSubscription();
      toast.success(result.message);
      await load();
    } catch {
      toast.error("Цуцлахад алдаа гарлаа");
    }
  };

  const historyColumns: Column<Subscription>[] = [
    {
      key: "package",
      header: "Багц",
      cell: (r) => <span className="font-medium">{r.package.name}</span>,
    },
    {
      key: "price",
      header: "Үнэ",
      align: "right",
      cell: (r) => (
        <span className="tabular-nums">{formatPrice(r.package.price)}</span>
      ),
    },
    {
      key: "status",
      header: "Төлөв",
      cell: (r) => (
        <Badge variant={STATUS_VARIANT[r.status] ?? "muted"}>
          {r.status_display}
        </Badge>
      ),
    },
    {
      key: "started",
      header: "Эхэлсэн",
      cell: (r) => (
        <span className="tabular-nums">{fmtDate(r.started_at)}</span>
      ),
    },
    {
      key: "expires",
      header: "Дуусах",
      cell: (r) => (
        <span className="tabular-nums">{fmtDate(r.expires_at)}</span>
      ),
    },
    {
      key: "renew",
      header: "Авто сунгалт",
      cell: (r) => (r.auto_renew ? "Тийм" : "Үгүй"),
    },
  ];

  const isOrg = agentType === "organization";

  return (
    <div className="space-y-3">
      <PageHeader
        title="Захиалга"
        description={`${isOrg ? "Байгууллагын" : "Агентийн"} багц сонгох, удирдах`}
      />

      {loading ? (
        <Skeleton className="h-28 w-full" />
      ) : subscription && usage ? (
        <Card className="border-primary/40">
          <CardContent className="flex flex-wrap items-start gap-4 py-3">
            <div className="min-w-48 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-base font-semibold">
                  {subscription.package.name}
                </p>
                <Badge
                  variant={STATUS_VARIANT[subscription.status] ?? "success"}
                >
                  {subscription.status_display}
                </Badge>
                {subscription.package.is_popular ? (
                  <Badge variant="warning">Түгээмэл</Badge>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                {formatPrice(subscription.package.price)} /{" "}
                {subscription.package.billing_period_display} ·{" "}
                {subscription.days_remaining} хоног үлдсэн
              </p>
            </div>
            <div className="grid min-w-64 flex-[2] gap-2 sm:grid-cols-2">
              <Meter
                label="Зарын хязгаар"
                used={usage.listings_count}
                max={usage.max_listings}
              />
              {usage.max_vip_listings > 0 ? (
                <Meter
                  label={
                    <span className="inline-flex items-center gap-1">
                      <Crown className="size-3 text-amber-500" /> VIP зар
                    </span>
                  }
                  used={usage.vip_listings_count}
                  max={usage.max_vip_listings}
                  barClassName="bg-amber-400"
                />
              ) : null}
            </div>
            <ConfirmButton
              title="Захиалга цуцлах"
              description="Та захиалгаа цуцлахдаа итгэлтэй байна уу?"
              confirmLabel="Цуцлах"
              destructive
              onConfirm={handleCancel}
            >
              <Button size="sm" variant="outline" className="text-destructive">
                Захиалга цуцлах
              </Button>
            </ConfirmButton>
          </CardContent>
        </Card>
      ) : null}

      <div>
        <h2 className="mb-2 text-sm font-semibold">
          {subscription ? "Багц солих" : "Багц сонгох"}
        </h2>
        {loading ? (
          <div className="grid gap-2 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-56" />
            ))}
          </div>
        ) : packages.length === 0 ? (
          <p className="rounded-lg border border-dashed bg-card px-3 py-6 text-center text-sm text-muted-foreground">
            Одоогоор сонгох багц алга.
          </p>
        ) : (
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {packages.map((pkg) => {
              const isCurrent = subscription?.package.id === pkg.id;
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
                        <Badge variant="warning">Түгээмэл</Badge>
                      ) : null}
                    </div>
                    <p>
                      <span className="text-xl font-bold text-primary tabular-nums">
                        {formatPrice(pkg.price)}
                      </span>
                      <span className="ml-1 text-xs text-muted-foreground">
                        / {pkg.billing_period_display}
                      </span>
                    </p>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col gap-2 pt-0">
                    {pkg.description ? (
                      <p className="text-xs text-muted-foreground">
                        {pkg.description}
                      </p>
                    ) : null}
                    <ul className="flex-1 space-y-1">
                      {pkg.features.map((f) => (
                        <li
                          key={f}
                          className="flex items-start gap-1.5 text-xs"
                        >
                          <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    {isCurrent ? (
                      <Button size="sm" variant="secondary" disabled>
                        Одоогийн багц
                      </Button>
                    ) : (
                      <ConfirmButton
                        title="Багц идэвхжүүлэх"
                        description={`«${pkg.name}» багцыг идэвхжүүлэх үү?`}
                        onConfirm={() => handleSubscribe(pkg)}
                      >
                        <Button
                          size="sm"
                          variant={pkg.is_popular ? "default" : "outline"}
                          disabled={subscribing !== null}
                        >
                          {subscribing === pkg.id ? (
                            <Loader2 className="animate-spin" />
                          ) : null}
                          Сонгох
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

      <div>
        <h2 className="mb-2 text-sm font-semibold">Захиалгын түүх</h2>
        <DataTable
          columns={historyColumns}
          rows={history}
          rowKey={(r) => r.id}
          loading={loading}
          emptyText="Захиалгын түүх байхгүй"
        />
      </div>
    </div>
  );
}
