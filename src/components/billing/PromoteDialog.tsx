"use client";

import { Loader2, Rocket } from "lucide-react";
import { useEffect, useState } from "react";

import { PaymentInstructions } from "@/components/billing/PaymentInstructions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fetchPlanUsage, fetchPromotionProducts, promoteListing } from "@/lib/api";
import { formatMnt, PROMOTION_META, promoActiveUntil } from "@/lib/pricing";
import { apiErrorMessage, cn } from "@/lib/utils";
import type { OrderResult, PlanUsage, PromotionKind, PromotionProduct, Property } from "@/types";

const fmtDate = (d: Date) => d.toLocaleDateString("mn-MN");

function activeUntil(property: Property, kind: PromotionKind) {
  if (kind === "urgent") return promoActiveUntil(property.urgent_until);
  if (kind === "featured") return promoActiveUntil(property.featured_until);
  if (kind === "vip") return promoActiveUntil(property.vip_until);
  return null;
}

/**
 * Зар сурталчлах цонх: Сэргээх / Яаралтай / Онцгой / VIP.
 * Багцын эрх эсвэл худалдсан кредит байвал шууд хэрэглэнэ, үгүй бол төлбөрийн захиалга үүсгэнэ.
 */
export function PromoteDialog({
  property,
  open,
  onOpenChange,
  onDone,
}: {
  property: Property | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone?: (message: string) => void;
}) {
  const [products, setProducts] = useState<PromotionProduct[]>([]);
  const [usage, setUsage] = useState<PlanUsage | null>(null);
  const [busy, setBusy] = useState<PromotionKind | null>(null);
  const [result, setResult] = useState<OrderResult | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setResult(null);
    setError("");
    void Promise.all([fetchPromotionProducts(), fetchPlanUsage()])
      .then(([p, u]) => {
        setProducts(p.filter((x) => x.quantity === 1));
        setUsage(u);
      })
      .catch(() => setError("Мэдээлэл ачаалахад алдаа гарлаа"));
  }, [open]);

  const creditsFor = (kind: PromotionKind) => {
    if (!usage || kind === "urgent") return 0;
    const c = usage.credits[kind];
    return c ? c.plan_remaining + c.purchased : 0;
  };

  const run = async (kind: PromotionKind, pay: boolean) => {
    if (!property) return;
    setBusy(kind);
    setError("");
    try {
      const res = await promoteListing(property.id, kind, { pay });
      if (res.applied) {
        onDone?.(res.message || "Идэвхжлээ");
        onOpenChange(false);
      } else {
        setResult(res);
      }
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Rocket className="size-4 text-primary" /> Зар сурталчлах
          </DialogTitle>
          <DialogDescription className="truncate">{property?.title}</DialogDescription>
        </DialogHeader>

        {result?.order ? (
          <div className="space-y-3">
            <p className="text-sm">
              Төлбөрийн захиалга үүслээ. Доорх данс руу шилжүүлсний дараа сурталчилгаа идэвхжинэ.
            </p>
            <PaymentInstructions order={result.order} payment={result.payment} />
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={() => {
                  onDone?.("Төлбөрийн захиалга үүслээ");
                  onOpenChange(false);
                }}
              >
                Ойлголоо
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {products.length === 0 && !error ? (
              <div className="flex justify-center py-6">
                <Loader2 className="size-5 animate-spin text-muted-foreground" />
              </div>
            ) : null}
            {products.map((p) => {
              const meta = PROMOTION_META[p.kind];
              const credits = creditsFor(p.kind);
              const until = property ? activeUntil(property, p.kind) : null;
              return (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3"
                >
                  <span
                    className={cn("rounded-md px-2 py-1 text-xs font-semibold", meta?.tone)}
                  >
                    {meta?.label ?? p.name}
                  </span>
                  <div className="min-w-40 flex-1">
                    <p className="text-sm font-medium">{p.description || meta?.hint}</p>
                    <p className="text-xs text-muted-foreground">
                      {until ? `Идэвхтэй: ${fmtDate(until)} хүртэл · ` : ""}
                      {credits > 0 ? `Танд ${credits} эрх үлдсэн` : formatMnt(p.price)}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {credits > 0 ? (
                      <Button size="sm" disabled={busy !== null} onClick={() => void run(p.kind, false)}>
                        {busy === p.kind ? <Loader2 className="animate-spin" /> : null}
                        Эрхээр
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant={credits > 0 ? "outline" : "default"}
                      disabled={busy !== null}
                      onClick={() => void run(p.kind, true)}
                    >
                      {busy === p.kind && credits === 0 ? <Loader2 className="animate-spin" /> : null}
                      {formatMnt(p.price)}
                    </Button>
                  </div>
                </div>
              );
            })}
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            {usage ? (
              <p className="pt-1 text-xs text-muted-foreground">
                Таны багц: <b>{usage.plan_name}</b>. Professional, Premium багц сар бүр Онцгой, VIP эрх
                өгдөг.
              </p>
            ) : null}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
