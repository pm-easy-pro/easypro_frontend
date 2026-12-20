"use client";

import { Copy } from "lucide-react";

import { formatMnt } from "@/lib/pricing";
import type { BillingOrder, PaymentInstructions as PI } from "@/types";

function CopyValue({ value }: { value: string }) {
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1 font-mono font-semibold hover:text-primary"
      onClick={() => void navigator.clipboard?.writeText(value)}
      title="Хуулах"
    >
      {value}
      <Copy className="size-3 opacity-60" />
    </button>
  );
}

/** Дансаар шилжүүлэх заавар — захиалгын код гүйлгээний утга дээр бичигдэнэ. */
export function PaymentInstructions({
  order,
  payment,
}: {
  order: BillingOrder;
  payment?: PI | null;
}) {
  const hasBank = Boolean(payment?.account_number);
  return (
    <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-medium">{order.description || order.product_name || order.package_name}</span>
        <span className="text-base font-bold tabular-nums">{formatMnt(order.amount)}</span>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
        <dt className="text-muted-foreground">Гүйлгээний утга</dt>
        <dd>
          <CopyValue value={order.reference} />
        </dd>
        {hasBank ? (
          <>
            <dt className="text-muted-foreground">Банк</dt>
            <dd>{payment?.bank_name}</dd>
            <dt className="text-muted-foreground">Данс</dt>
            <dd>
              <CopyValue value={payment!.account_number} />
            </dd>
            {payment?.account_holder ? (
              <>
                <dt className="text-muted-foreground">Хүлээн авагч</dt>
                <dd>{payment.account_holder}</dd>
              </>
            ) : null}
          </>
        ) : (
          <>
            <dt className="text-muted-foreground">Данс</dt>
            <dd>Дансны мэдээллийг EasyPro-гийн ажилтан утсаар өгнө.</dd>
          </>
        )}
      </dl>
      <p className="text-xs text-muted-foreground">
        {payment?.note ||
          "Гүйлгээний утга дээр захиалгын кодыг заавал бичнэ үү. Төлбөр орсны дараа ажлын цагаар баталгаажна."}
      </p>
    </div>
  );
}
