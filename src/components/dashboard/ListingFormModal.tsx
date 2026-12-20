"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  BUILDING_TYPE_OPTIONS,
  defaultCreateValues,
  listingStatusOptions,
  toFormValues,
  toPayload,
  type PropertyFormValues,
} from "@/components/dashboard/listingForm";
import { Field } from "@/components/erp/Field";
import { SpecEditor } from "@/components/erp/SpecEditor";
import { GeocodeStatusHint, LocationPicker, type GeocodeStatus } from "@/components/map/LocationPicker";
import { listingPhoneChoices, PhoneChoiceSwitch } from "@/components/profile/ContactPhonesEditor";
import { PropertyImageUploader } from "@/components/property/PropertyImageUploader";
import { PropertyVideoUploader } from "@/components/property/PropertyVideoUploader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "@/components/ui/sonner";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { createManageProperty, fetchFilterOptions, updateManageProperty } from "@/lib/api";
import { getCategorySpec, showsRoomCount } from "@/lib/category-specs";
import { LAND_RIGHT_OPTIONS, LAND_USE_OPTIONS } from "@/lib/land-options";
import { getAgentPortalUrl } from "@/lib/portals";
import { PROPERTY_CATEGORIES } from "@/lib/property-categories";
import { useAuth } from "@/providers/AuthProvider";
import type { FilterOption, FilterOptions, Property } from "@/types";

interface ListingFormModalProps {
  open: boolean;
  editing: Property | null;
  isStaff: boolean;
  isCompanyAdmin: boolean;
  onClose: () => void;
  onSaved: (property: Property) => void;
}

type Errors = Partial<Record<keyof PropertyFormValues, string>>;

function OptionSelect({
  value,
  onChange,
  options,
  placeholder = "Сонгох",
  id,
}: {
  value?: string;
  onChange: (v: string) => void;
  options: readonly FilterOption[] | FilterOption[];
  placeholder?: string;
  id?: string;
}) {
  return (
    <Select value={value || undefined} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function NumberInput({
  value,
  onChange,
  ...rest
}: Omit<React.ComponentProps<typeof Input>, "value" | "onChange"> & {
  value?: number | null;
  onChange: (v: number | null) => void;
}) {
  return (
    <Input
      type="number"
      inputMode="decimal"
      value={value == null ? "" : String(value)}
      onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
      {...rest}
    />
  );
}

export function ListingFormModal({
  open,
  editing,
  isStaff,
  isCompanyAdmin,
  onClose,
  onSaved,
}: ListingFormModalProps) {
  const { user } = useAuth();
  const [values, setValues] = useState<PropertyFormValues>(defaultCreateValues() as PropertyFormValues);
  const [errors, setErrors] = useState<Errors>({});
  const [options, setOptions] = useState<FilterOptions | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [geocodeStatus, setGeocodeStatus] = useState<GeocodeStatus>("idle");
  const [tab, setTab] = useState("main");

  const phoneChoices = useMemo(
    () => listingPhoneChoices(user || { phone: "" }, [editing?.contact_phone]),
    [user, editing?.contact_phone],
  );
  const profilePhonesHref =
    user?.agent_profile?.agent_type === "individual" ? getAgentPortalUrl("/profile") : "/profile";

  useEffect(() => {
    if (!open) return;
    fetchFilterOptions().then(setOptions).catch(() => undefined);
    setGeocodeStatus("idle");
    setErrors({});
    setTab("main");
    const firstPhone = listingPhoneChoices(user || { phone: "" })[0] || "";
    if (editing) {
      const v = toFormValues(editing);
      if (!v.contact_phone) v.contact_phone = firstPhone;
      setValues(v);
    } else {
      setValues({ ...(defaultCreateValues() as PropertyFormValues), contact_phone: firstPhone });
    }
  }, [open, editing, user]);

  const set = <K extends keyof PropertyFormValues>(key: K, v: PropertyFormValues[K]) => {
    setValues((prev) => {
      const next = { ...prev, [key]: v };
      if (key === "property_type") {
        if (v === "land") next.listing_type = "sell";
        if (v !== prev.property_type) next.specs = {};
      }
      return next;
    });
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const isLand = values.property_type === "land";
  const hasSpecs = Boolean(getCategorySpec(values.property_type));
  const mapPos =
    values.latitude != null && values.longitude != null
      ? { lat: Number(values.latitude), lng: Number(values.longitude) }
      : null;
  const mapSearchQuery =
    (values.unofficial_addresses_text || "").split("\n").map((s) => s.trim()).find(Boolean) ||
    values.official_address ||
    "";

  const validate = (): Errors => {
    const e: Errors = {};
    if (!values.title?.trim()) e.title = "Гарчиг оруулна уу";
    if (!values.description?.trim()) e.description = "Тайлбар оруулна уу";
    if (!values.district) e.district = "Дүүрэг сонгоно уу";
    if (!values.official_address?.trim()) e.official_address = "Хаяг оруулна уу";
    if (!(Number(values.price) > 0)) e.price = "Үнэ оруулна уу";
    if (!(Number(values.area_m2) > 0)) e.area_m2 = "Талбай оруулна уу";
    if (String(values.contact_phone || "").replace(/\D/g, "").length !== 8) {
      e.contact_phone = "8 оронтой дугаар оруулна уу";
    }
    if (isLand && !values.land_right_type) e.land_right_type = "Эрхийн төрөл сонгоно уу";
    if (isLand && !values.land_use_type) e.land_use_type = "Ашиглалтын төрөл сонгоно уу";
    return e;
  };

  const TAB_OF: Partial<Record<keyof PropertyFormValues, string>> = {
    district: "location",
    official_address: "location",
    contact_phone: "main",
  };

  const handleSubmit = async () => {
    const e = validate();
    setErrors(e);
    const keys = Object.keys(e) as (keyof PropertyFormValues)[];
    if (keys.length) {
      setTab(TAB_OF[keys[0]] ?? (["land_right_type", "land_use_type"].includes(keys[0]) ? "details" : "main"));
      toast.warning(Object.values(e).slice(0, 3).join(" · "));
      return;
    }
    setSubmitting(true);
    try {
      const payload = toPayload(values, editing);
      const saved = editing
        ? await updateManageProperty(editing.id, payload)
        : await createManageProperty(payload);
      toast.success(editing ? "Зар шинэчлэгдлээ" : "Зар үүслээ");
      onSaved(saved);
      onClose();
    } catch {
      toast.error("Хадгалахад алдаа гарлаа");
    } finally {
      setSubmitting(false);
    }
  };

  const listingTypeOptions = (options?.listing_types || [
    { value: "sell", label: "Зарна" },
    { value: "rent", label: "Түрээслүүлнэ" },
  ]).filter((o) => (isLand ? o.value === "sell" : o.value === "sell" || o.value === "rent"));

  const errCount = (fields: (keyof PropertyFormValues)[]) => fields.filter((f) => errors[f]).length;
  const tabBadge = (n: number) =>
    n ? <span className="ml-1 rounded-full bg-destructive px-1 text-[10px] text-white">{n}</span> : null;

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>{editing ? `Зар засах #${editing.id}` : "Шинэ зар"}</SheetTitle>
          <SheetDescription>Шаардлагатай талбарыг * тэмдэглэсэн.</SheetDescription>
        </SheetHeader>

        <Tabs value={tab} onValueChange={setTab} className="min-h-0 flex-1 gap-0">
          <div className="border-b px-4 py-2">
            <TabsList>
              <TabsTrigger value="main">
                Үндсэн{tabBadge(errCount(["title", "description", "price", "area_m2", "contact_phone"]))}
              </TabsTrigger>
              <TabsTrigger value="location">
                Байршил{tabBadge(errCount(["district", "official_address"]))}
              </TabsTrigger>
              <TabsTrigger value="details">
                Үзүүлэлт{tabBadge(errCount(["land_right_type", "land_use_type"]))}
              </TabsTrigger>
              <TabsTrigger value="media">Медиа</TabsTrigger>
              <TabsTrigger value="settings">Тохиргоо</TabsTrigger>
            </TabsList>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
            <TabsContent value="main" className="space-y-3">
              <Field label="Гарчиг" required error={errors.title}>
                <Input value={values.title || ""} onChange={(e) => set("title", e.target.value)} />
              </Field>
              <Field label="Тайлбар" required error={errors.description}>
                <Textarea rows={4} value={values.description || ""} onChange={(e) => set("description", e.target.value)} />
              </Field>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                <Field label="Ангилал" required>
                  <OptionSelect
                    value={values.property_type}
                    onChange={(v) => set("property_type", v)}
                    options={PROPERTY_CATEGORIES.map(({ value, label }) => ({ value, label }))}
                  />
                </Field>
                <Field label="Зарын төрөл" required>
                  <OptionSelect value={values.listing_type} onChange={(v) => set("listing_type", v)} options={listingTypeOptions} />
                </Field>
                <Field label="Нөхцөл">
                  <OptionSelect value={values.condition} onChange={(v) => set("condition", v)} options={options?.conditions || []} />
                </Field>
                <Field label="Үнэ (₮)" required error={errors.price}>
                  <NumberInput value={values.price} onChange={(v) => set("price", v ?? 0)} min={0} step={100000} />
                </Field>
                <Field label="Талбай (м²)" required error={errors.area_m2}>
                  <NumberInput value={values.area_m2} onChange={(v) => set("area_m2", v ?? 0)} min={0} step={0.5} />
                </Field>
                {showsRoomCount(values.property_type) ? (
                  <Field label="Өрөө">
                    <NumberInput value={values.room_count} onChange={(v) => set("room_count", v ?? 1)} min={1} />
                  </Field>
                ) : null}
              </div>
              <Field
                label="Зар дээрх утас"
                required
                error={errors.contact_phone}
                hint={
                  phoneChoices.length > 1 ? (
                    "Дугаар дарж солино. Нэмэлт дугаараа профайл дээрээ оруулна."
                  ) : (
                    <>
                      Нэмэлт дугаар{" "}
                      <Link href={profilePhonesHref} className="font-medium text-primary hover:underline">
                        профайл
                      </Link>{" "}
                      дээр нэмээд эндээс сонгоно.
                    </>
                  )
                }
              >
                {phoneChoices.length > 0 ? (
                  <PhoneChoiceSwitch
                    options={phoneChoices}
                    value={values.contact_phone}
                    onChange={(v) => set("contact_phone", v)}
                  />
                ) : (
                  <Input
                    placeholder="99112233"
                    inputMode="numeric"
                    maxLength={8}
                    value={values.contact_phone || ""}
                    onChange={(e) => set("contact_phone", e.target.value.replace(/\D/g, "").slice(0, 8))}
                  />
                )}
              </Field>
            </TabsContent>

            <TabsContent value="location" className="space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Дүүрэг" required error={errors.district}>
                  <OptionSelect
                    value={values.district}
                    onChange={(v) => set("district", v)}
                    options={options?.district_choices || []}
                  />
                </Field>
                <Field label="Албан ёсны хаяг" required error={errors.official_address}>
                  <Input value={values.official_address || ""} onChange={(e) => set("official_address", e.target.value)} />
                </Field>
              </div>
              <Field label="Бусад нэршил" hint="Мөр бүрт нэг нэршил. Эхний мөрөөр газрын зураг хайна.">
                <Textarea
                  rows={2}
                  placeholder="Жишээ: Солонго хотхон"
                  value={values.unofficial_addresses_text || ""}
                  onChange={(e) => set("unofficial_addresses_text", e.target.value)}
                />
              </Field>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <Label>Газрын зураг дээрх байршил</Label>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                      mapPos ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {mapPos ? "Тэмдэглэгдсэн" : "Pin тавина уу"}
                  </span>
                </div>
                <LocationPicker
                  value={mapPos}
                  searchQuery={mapSearchQuery}
                  onChange={(pos) => setValues((prev) => ({ ...prev, latitude: pos.lat, longitude: pos.lng }))}
                  onGeocodeStatus={setGeocodeStatus}
                  className="h-64"
                />
                <GeocodeStatusHint status={geocodeStatus} />
              </div>
            </TabsContent>

            <TabsContent value="details" className="space-y-4">
              {isLand ? (
                <div className="grid gap-3 md:grid-cols-3">
                  <Field label="Нэгж талбарын дугаар">
                    <Input value={values.parcel_number || ""} onChange={(e) => set("parcel_number", e.target.value)} />
                  </Field>
                  <Field label="Эрхийн төрөл" required error={errors.land_right_type}>
                    <OptionSelect
                      value={values.land_right_type}
                      onChange={(v) => set("land_right_type", v)}
                      options={LAND_RIGHT_OPTIONS.map(({ value, label }) => ({ value, label }))}
                    />
                  </Field>
                  <Field label="Ашиглалтын төрөл" required error={errors.land_use_type}>
                    <OptionSelect
                      value={values.land_use_type}
                      onChange={(v) => set("land_use_type", v)}
                      options={LAND_USE_OPTIONS.map(({ value, label }) => ({ value, label }))}
                    />
                  </Field>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <Field label="Давхар">
                      <NumberInput value={values.floor} onChange={(v) => set("floor", v)} />
                    </Field>
                    <Field label="Нийт давхар">
                      <NumberInput value={values.total_floor} onChange={(v) => set("total_floor", v)} />
                    </Field>
                    <Field label="Баригдсан он">
                      <NumberInput value={values.year_built} onChange={(v) => set("year_built", v)} min={1950} max={2030} />
                    </Field>
                    <Field label="Угаалгын өрөө">
                      <NumberInput value={values.bathroom_count} onChange={(v) => set("bathroom_count", v)} min={0} />
                    </Field>
                    <Field label="Барилгын хийц" className="col-span-2">
                      <OptionSelect
                        value={values.building_type}
                        onChange={(v) => set("building_type", v)}
                        options={BUILDING_TYPE_OPTIONS}
                      />
                    </Field>
                    {values.property_type === "apartment" ? (
                      <Field label="Цонхны тоо">
                        <NumberInput value={values.window_count} onChange={(v) => set("window_count", v)} min={0} />
                      </Field>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    {(
                      [
                        ["has_elevator", "Лифт"],
                        ["garage", "Гараж"],
                        ["balcony", "Тагт"],
                        ["furnished", "Тавилгатай"],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="flex items-center gap-2 text-[13px]">
                        <Checkbox checked={Boolean(values[key])} onCheckedChange={(c) => set(key, c === true)} />
                        {label}
                      </label>
                    ))}
                  </div>
                </>
              )}

              {hasSpecs ? (
                <SpecEditor
                  propertyType={values.property_type}
                  listingType={values.listing_type}
                  value={values.specs || {}}
                  onChange={(specs) => set("specs", specs)}
                />
              ) : null}

              {!isLand ? (
                <Field label="Төлбөрийн нөхцөл">
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {(options?.payment_terms || []).map((o) => {
                      const list = values.payment_terms || [];
                      return (
                        <label key={o.value} className="flex items-center gap-2 text-[13px]">
                          <Checkbox
                            checked={list.includes(o.value)}
                            onCheckedChange={(c) =>
                              set("payment_terms", c === true ? [...list, o.value] : list.filter((x) => x !== o.value))
                            }
                          />
                          {o.label}
                        </label>
                      );
                    })}
                  </div>
                </Field>
              ) : null}
            </TabsContent>

            <TabsContent value="media" className="space-y-4">
              <Field label="Зургууд">
                <PropertyImageUploader
                  value={values.images || []}
                  onChange={(urls) => set("images", urls)}
                  onBusyChange={setMediaBusy}
                />
              </Field>
              <Field label="Бичлэг">
                <PropertyVideoUploader
                  value={values.videos || []}
                  onChange={(urls) => set("videos", urls)}
                  onBusyChange={setMediaBusy}
                />
              </Field>
            </TabsContent>

            <TabsContent value="settings" className="space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="Төлөв">
                  <OptionSelect
                    value={values.status}
                    onChange={(v) => set("status", v)}
                    options={listingStatusOptions(isStaff, editing?.status)}
                  />
                </Field>
                {isStaff ? (
                  <Field label="Зарын эзэн">
                    <OptionSelect
                      value={values.listing_owner_type}
                      onChange={(v) => set("listing_owner_type", v)}
                      options={options?.listing_owner_types || []}
                    />
                  </Field>
                ) : null}
              </div>
              <div className="divide-y rounded-md border">
                {(
                  [
                    ["is_active", "Идэвхтэй", "Нийтийн хайлтад харагдана", true],
                    ["is_vip", "VIP", "Жагсаалтын дээр гарна", isStaff || isCompanyAdmin],
                    ["is_verified", "Баталгаажсан", "Платформ шалгасан", isStaff],
                  ] as const
                )
                  .filter(([, , , show]) => show)
                  .map(([key, label, hint]) => (
                    <label key={key} className="flex items-center justify-between gap-3 px-3 py-2">
                      <span>
                        <span className="block text-[13px] font-medium">{label}</span>
                        <span className="block text-[11px] text-muted-foreground">{hint}</span>
                      </span>
                      <Switch checked={Boolean(values[key])} onCheckedChange={(c) => set(key, c)} />
                    </label>
                  ))}
              </div>
            </TabsContent>
          </div>
        </Tabs>

        <div className="flex items-center justify-end gap-2 border-t bg-muted/30 px-4 py-2.5">
          <Button variant="outline" onClick={onClose}>
            Болих
          </Button>
          <Button onClick={() => void handleSubmit()} disabled={submitting || mediaBusy}>
            {submitting ? <Loader2 className="animate-spin" /> : null}
            Хадгалах
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
