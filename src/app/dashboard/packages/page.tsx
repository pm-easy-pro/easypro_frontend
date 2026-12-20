"use client";

import Link from "next/link";
import { BarChart3, Loader2, Pencil, Plus, Power } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { PromotionPricesTable } from "@/components/billing/PromotionPricesTable";
import { ConfirmButton } from "@/components/erp/ConfirmButton";
import { DataTable, type Column } from "@/components/erp/DataTable";
import { Field } from "@/components/erp/Field";
import { PageHeader } from "@/components/erp/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "@/components/ui/sonner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { createPackage, deletePackage, fetchManagePackages, updatePackage } from "@/lib/api";
import { apiErrorMessage } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { portalPath, usePortal } from "@/providers/PortalProvider";
import type { SubscriptionPackage, SubscriptionPackagePayload } from "@/types";

interface PackageFormValues {
  name: string;
  slug: string;
  description: string;
  target_type: "individual" | "organization";
  price: string;
  billing_period: "monthly" | "yearly";
  max_listings: string;
  max_vip_listings: string;
  price_yearly: string;
  listing_duration_days: string;
  max_images: string;
  bump_credits: string;
  featured_credits: string;
  vip_credits: string;
  verification_credits: string;
  seats: string;
  profile_level: string;
  crm_level: string;
  allow_video: boolean;
  xml_import: boolean;
  featuresText: string;
  is_popular: boolean;
  sort_order: string;
  is_active: boolean;
}

const EMPTY: PackageFormValues = {
  name: "",
  slug: "",
  description: "",
  target_type: "individual",
  price: "",
  billing_period: "monthly",
  max_listings: "5",
  max_vip_listings: "0",
  price_yearly: "",
  listing_duration_days: "30",
  max_images: "10",
  bump_credits: "0",
  featured_credits: "0",
  vip_credits: "0",
  verification_credits: "0",
  seats: "1",
  profile_level: "basic",
  crm_level: "none",
  allow_video: false,
  xml_import: false,
  featuresText: "",
  is_popular: false,
  sort_order: "0",
  is_active: true,
};

const formatPrice = (value: string | number) => `${Number(value).toLocaleString("mn-MN")}₮`;

function toFormValues(pkg: SubscriptionPackage): PackageFormValues {
  return {
    name: pkg.name,
    slug: pkg.slug || "",
    description: pkg.description || "",
    target_type: pkg.target_type,
    price: String(Number(pkg.price)),
    billing_period: pkg.billing_period,
    max_listings: String(pkg.max_listings),
    max_vip_listings: String(pkg.max_vip_listings),
    price_yearly: pkg.price_yearly ? String(Number(pkg.price_yearly)) : "",
    listing_duration_days: String(pkg.listing_duration_days ?? 30),
    max_images: String(pkg.max_images ?? 10),
    bump_credits: String(pkg.bump_credits ?? 0),
    featured_credits: String(pkg.featured_credits ?? 0),
    vip_credits: String(pkg.vip_credits ?? 0),
    verification_credits: String(pkg.verification_credits ?? 0),
    seats: String(pkg.seats ?? 1),
    profile_level: pkg.profile_level || "basic",
    crm_level: pkg.crm_level || "none",
    allow_video: Boolean(pkg.allow_video),
    xml_import: Boolean(pkg.xml_import),
    featuresText: pkg.features.join("\n"),
    is_popular: pkg.is_popular,
    sort_order: String(pkg.sort_order),
    is_active: pkg.is_active ?? true,
  };
}

function toPayload(v: PackageFormValues): SubscriptionPackagePayload {
  return {
    name: v.name.trim(),
    slug: v.slug.trim() || undefined,
    description: v.description.trim(),
    target_type: v.target_type,
    price: Number(v.price),
    billing_period: v.billing_period,
    max_listings: Number(v.max_listings),
    max_vip_listings: Number(v.max_vip_listings || 0),
    price_yearly: v.price_yearly.trim() ? Number(v.price_yearly) : null,
    listing_duration_days: Number(v.listing_duration_days || 30),
    max_images: Number(v.max_images || 10),
    bump_credits: Number(v.bump_credits || 0),
    featured_credits: Number(v.featured_credits || 0),
    vip_credits: Number(v.vip_credits || 0),
    verification_credits: Number(v.verification_credits || 0),
    seats: Number(v.seats || 1),
    profile_level: v.profile_level,
    crm_level: v.crm_level,
    allow_video: v.allow_video,
    xml_import: v.xml_import,
    features: v.featuresText
      .split("\n")
      .map((f) => f.trim())
      .filter(Boolean),
    is_popular: v.is_popular,
    sort_order: Number(v.sort_order || 0),
    is_active: v.is_active,
  };
}

const isNonNegInt = (s: string) => /^\d+$/.test(s.trim());

export default function DashboardPackagesPage() {
  const { user } = useAuth();
  const isStaff = Boolean(user?.is_staff);
  const portal = usePortal();
  const reportHref = (id: number) => portalPath(portal.basePath, `packages/${id}`);
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SubscriptionPackage | null>(null);
  const [values, setValues] = useState<PackageFormValues>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof PackageFormValues, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setPackages(await fetchManagePackages());
    } catch {
      toast.error("Багцууд ачаалахад алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isStaff) void load();
    else setLoading(false);
  }, [isStaff, load]);

  const set = <K extends keyof PackageFormValues>(key: K, value: PackageFormValues[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const openForm = (pkg: SubscriptionPackage | null) => {
    setEditing(pkg);
    setValues(pkg ? toFormValues(pkg) : EMPTY);
    setErrors({});
    setOpen(true);
  };

  const handleSubmit = async () => {
    const e: typeof errors = {};
    if (!values.name.trim()) e.name = "Нэр оруулна уу";
    if (!values.price.trim() || Number.isNaN(Number(values.price)) || Number(values.price) < 0)
      e.price = "Үнэ оруулна уу";
    if (!isNonNegInt(values.max_listings)) e.max_listings = "0 эсвэл түүнээс их бүхэл тоо";
    if (values.max_vip_listings && !isNonNegInt(values.max_vip_listings)) e.max_vip_listings = "Бүхэл тоо";
    if (values.sort_order && !isNonNegInt(values.sort_order)) e.sort_order = "Бүхэл тоо";
    for (const k of [
      "listing_duration_days",
      "max_images",
      "bump_credits",
      "featured_credits",
      "vip_credits",
      "verification_credits",
      "seats",
    ] as const) {
      if (values[k] && !isNonNegInt(values[k])) e[k] = "Бүхэл тоо";
    }
    if (values.price_yearly && !isNonNegInt(values.price_yearly)) e.price_yearly = "Бүхэл тоо";
    setErrors(e);
    if (Object.keys(e).length) return;

    setSubmitting(true);
    try {
      const payload = toPayload(values);
      if (editing) {
        await updatePackage(editing.id, payload);
        toast.success("Багц шинэчлэгдлээ");
      } else {
        await createPackage(payload);
        toast.success("Шинэ багц үүслээ");
      }
      setOpen(false);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Хадгалахад алдаа гарлаа"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async (pkg: SubscriptionPackage) => {
    try {
      await deletePackage(pkg.id);
      toast.success("Багц идэвхгүй боллоо");
      await load();
    } catch {
      toast.error("Идэвхгүй болгоход алдаа гарлаа");
    }
  };

  const columns: Column<SubscriptionPackage>[] = [
    {
      key: "name",
      header: "Нэр",
      cell: (r) => (
        <div className="flex items-center gap-1.5">
          <Link href={reportHref(r.id)} className="font-medium text-primary hover:underline">
            {r.name}
          </Link>
          {r.is_popular ? <Badge variant="warning">Түгээмэл</Badge> : null}
        </div>
      ),
    },
    { key: "target", header: "Зорилтот", cell: (r) => r.target_type_display },
    {
      key: "price",
      header: "Үнэ",
      align: "right",
      cell: (r) => (
        <div className="leading-tight">
          <p className="tabular-nums">{formatPrice(r.price)}</p>
          <p className="text-[11px] text-muted-foreground">
            {r.price_yearly ? `жил ${formatPrice(r.price_yearly)}` : "сар"}
          </p>
        </div>
      ),
    },
    { key: "max", header: "Зар", align: "right", cell: (r) => <span className="tabular-nums">{r.max_listings}</span> },
    { key: "days", header: "Хоног", align: "right", cell: (r) => <span className="tabular-nums">{r.listing_duration_days}</span> },
    { key: "img", header: "Зураг", align: "right", cell: (r) => <span className="tabular-nums">{r.max_images}{r.allow_video ? "+🎥" : ""}</span> },
    {
      key: "credits",
      header: "Сэргээх / Онцгой / VIP",
      align: "right",
      cell: (r) => (
        <span className="tabular-nums">
          {r.bump_credits} / {r.featured_credits} / {r.vip_credits}
        </span>
      ),
    },
    { key: "seats", header: "Seat", align: "right", cell: (r) => <span className="tabular-nums">{r.seats}</span> },
    { key: "sort", header: "Эрэмбэ", align: "right", cell: (r) => <span className="tabular-nums">{r.sort_order}</span> },
    {
      key: "status",
      header: "Төлөв",
      cell: (r) => (r.is_active ? <Badge variant="success">Идэвхтэй</Badge> : <Badge variant="muted">Идэвхгүй</Badge>),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <div className="flex justify-end gap-0.5">
          <Button size="icon-sm" variant="ghost" aria-label="Тайлан" asChild>
            <Link href={reportHref(r.id)}>
              <BarChart3 />
            </Link>
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label="Засах" onClick={() => openForm(r)}>
            <Pencil />
          </Button>
          <ConfirmButton
            title="Багц идэвхгүй болгох"
            description={`«${r.name}» багцыг идэвхгүй болгох уу?`}
            destructive
            onConfirm={() => handleDeactivate(r)}
          >
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label="Идэвхгүй болгох"
              className="text-destructive hover:text-destructive"
              disabled={r.is_active === false}
            >
              <Power />
            </Button>
          </ConfirmButton>
        </div>
      ),
    },
  ];

  if (!isStaff) {
    return (
      <div className="rounded-lg border bg-card p-4">
        <p className="font-semibold">Зөвшөөрөлгүй</p>
        <p className="mt-1 text-sm text-muted-foreground">Багц удирдах эрх зөвхөн админ хэрэглэгчид байна.</p>
      </div>
    );
  }

  type NumKey =
    | "price"
    | "sort_order"
    | "max_listings"
    | "max_vip_listings"
    | "price_yearly"
    | "listing_duration_days"
    | "max_images"
    | "bump_credits"
    | "featured_credits"
    | "vip_credits"
    | "verification_credits"
    | "seats";
  const numberField = (key: NumKey, label: string, required?: boolean) => (
    <Field label={label} required={required} error={errors[key]}>
      <Input
        type="number"
        min={0}
        step={key === "price" || key === "price_yearly" ? 100 : 1}
        value={values[key]}
        onChange={(e) => set(key, e.target.value)}
        aria-invalid={Boolean(errors[key])}
      />
    </Field>
  );

  return (
    <div>
      <PageHeader
        title="Багцууд"
        description="Багц үүсгэх, засах, идэвхгүй болгох. Нэр дээр дарж тайланг харна."
        actions={
          <Button size="sm" onClick={() => openForm(null)}>
            <Plus /> Шинэ багц
          </Button>
        }
      />

      <DataTable columns={columns} rows={packages} rowKey={(r) => r.id} loading={loading} emptyText="Багц байхгүй" />
      <PromotionPricesTable />

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>{editing ? `Багц засах · ${editing.name}` : "Шинэ багц"}</SheetTitle>
            <SheetDescription>Шаардлагатай талбарыг * тэмдэглэсэн.</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Нэр" required error={errors.name}>
                <Input
                  value={values.name}
                  placeholder="Про"
                  onChange={(e) => set("name", e.target.value)}
                  aria-invalid={Boolean(errors.name)}
                />
              </Field>
              <Field label="Slug" hint="Латин үсгээр. Нэр кирилл бол заавал бөглөнө.">
                <Input value={values.slug} placeholder="agent-pro" onChange={(e) => set("slug", e.target.value)} />
              </Field>
            </div>
            <Field label="Тайлбар">
              <Textarea rows={2} value={values.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Зорилтот хэрэглэгч" required>
                <Select value={values.target_type} onValueChange={(v) => set("target_type", v as PackageFormValues["target_type"])}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="individual">Хувь хүн агент</SelectItem>
                    <SelectItem value="organization">Байгууллага</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              {numberField("sort_order", "Эрэмбэ")}
              {numberField("price", "Сарын үнэ (₮)", true)}
              {numberField("price_yearly", "Жилийн үнэ (₮, хоосон = боломжгүй)")}
              {numberField("max_listings", "Идэвхтэй зар", true)}
              {numberField("listing_duration_days", "Зарын хугацаа (хоног)")}
              {numberField("max_images", "Зураг / зар")}
              {numberField("seats", "Хэрэглэгч (seat)")}
              {numberField("bump_credits", "Сэргээх / сар")}
              {numberField("featured_credits", "Онцгой / сар")}
              {numberField("vip_credits", "VIP / сар")}
              {numberField("verification_credits", "Баталгаажуулалт / сар")}
              <Field label="Профайл">
                <Select value={values.profile_level} onValueChange={(v) => set("profile_level", v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="basic">Энгийн</SelectItem>
                    <SelectItem value="verified">Баталгаажсан</SelectItem>
                    <SelectItem value="brand">Баталгаажсан + брэнд</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="CRM, статистик">
                <Select value={values.crm_level} onValueChange={(v) => set("crm_level", v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Байхгүй</SelectItem>
                    <SelectItem value="views">Үзэлт</SelectItem>
                    <SelectItem value="leads">Лид, хандалт, дуудлага</SelectItem>
                    <SelectItem value="market">+ Зах зээлийн тайлан</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field label="Онцлогууд" hint="Мөр бүрт нэг онцлог">
              <Textarea
                rows={4}
                value={values.featuresText}
                placeholder={"20 хүртэл зар\n3 VIP зар\n24/7 дэмжлэг"}
                onChange={(e) => set("featuresText", e.target.value)}
              />
            </Field>
            <div className="divide-y rounded-lg border">
              {(
                [
                  ["allow_video", "Видео, 360°", "Зарт видео оруулах эрх"],
                  ["xml_import", "XML импорт", "Агентлагийн зар бөөнөөр оруулах"],
                  ["is_popular", "Түгээмэл", "Багц сонгох хэсэгт онцолж харуулна"],
                  ["is_active", "Идэвхтэй", "Идэвхгүй багцыг шинээр сонгох боломжгүй"],
                ] as const
              ).map(([key, label, hint]) => (
                <label key={key} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span>
                    <span className="block text-[13px] font-medium">{label}</span>
                    <span className="block text-[11px] text-muted-foreground">{hint}</span>
                  </span>
                  <Switch checked={values[key]} onCheckedChange={(c) => set(key, c)} />
                </label>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 border-t bg-muted/30 px-4 py-2.5">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Болих
            </Button>
            <Button onClick={() => void handleSubmit()} disabled={submitting}>
              {submitting ? <Loader2 className="animate-spin" /> : null}
              Хадгалах
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
