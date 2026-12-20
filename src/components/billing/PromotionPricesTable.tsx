"use client";

import { Save } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { Switch } from "@/components/ui/switch";
import { fetchManagePromotionProducts, updatePromotionProduct } from "@/lib/api";
import { apiErrorMessage } from "@/lib/utils";
import type { PromotionProduct } from "@/types";

/** Staff: нэг удаагийн сурталчилгааны (Сэргээх, Яаралтай, Онцгой, VIP) үнэ засах. */
export function PromotionPricesTable() {
  const [rows, setRows] = useState<PromotionProduct[]>([]);
  const [draft, setDraft] = useState<Record<number, string>>({});

  const load = useCallback(async () => {
    try {
      setRows(await fetchManagePromotionProducts());
      setDraft({});
    } catch {
      toast.error("Сурталчилгааны үнэ ачаалахад алдаа гарлаа");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (row: PromotionProduct, patch: Partial<PromotionProduct>) => {
    try {
      await updatePromotionProduct(row.id, patch);
      toast.success(`«${row.name}» шинэчлэгдлээ`);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  return (
    <Card className="mt-3">
      <CardHeader>
        <CardTitle>Нэг удаагийн зар сурталчилгаа</CardTitle>
      </CardHeader>
      <CardContent className="divide-y p-0">
        {rows.map((r) => {
          const value = draft[r.id] ?? String(Number(r.price));
          const changed = value !== String(Number(r.price));
          return (
            <div key={r.id} className="flex flex-wrap items-center gap-3 px-3 py-2">
              <div className="min-w-48 flex-1">
                <p className="text-[13px] font-medium">
                  {r.name} {r.quantity > 1 ? <Badge variant="info">×{r.quantity}</Badge> : null}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {r.description}
                  {r.duration_days ? ` · ${r.duration_days} хоног` : ""}
                </p>
              </div>
              <Input
                type="number"
                min={0}
                step={100}
                className="h-8 w-28 text-right tabular-nums"
                value={value}
                onChange={(e) => setDraft((d) => ({ ...d, [r.id]: e.target.value }))}
              />
              <span className="text-xs text-muted-foreground">₮</span>
              <Button
                size="icon-sm"
                variant="ghost"
                disabled={!changed}
                aria-label="Хадгалах"
                onClick={() => void save(r, { price: value })}
              >
                <Save />
              </Button>
              <Switch
                checked={r.is_active}
                onCheckedChange={(c) => void save(r, { is_active: c })}
                aria-label="Идэвхтэй"
              />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
