"use client";

import Link from "next/link";
import { Building2, ImagePlus, Loader2, Pencil, Plus, Power, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { ConfirmButton } from "@/components/erp/ConfirmButton";
import { DataTable, type Column } from "@/components/erp/DataTable";
import { Field } from "@/components/erp/Field";
import { FilterSelect } from "@/components/erp/FilterSelect";
import { PageHeader } from "@/components/erp/PageHeader";
import { SearchInput } from "@/components/erp/SearchInput";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "@/components/ui/sonner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  createManageCompany,
  deleteManageCompany,
  fetchAgents,
  fetchManageCompanies,
  updateManageCompany,
} from "@/lib/api";
import { apiErrorMessage } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { portalPath, usePortal } from "@/providers/PortalProvider";
import type { Agent, AgentCompanyPayload } from "@/types";

interface CompanyFormValues {
  company_name: string;
  slug: string;
  phone: string;
  email: string;
  address: string;
  bio: string;
  is_verified: boolean;
  is_active: boolean;
  admin_username: string;
  admin_password: string;
  admin_email: string;
  admin_phone: string;
}

const EMPTY: CompanyFormValues = {
  company_name: "",
  slug: "",
  phone: "",
  email: "",
  address: "",
  bio: "",
  is_verified: false,
  is_active: true,
  admin_username: "",
  admin_password: "",
  admin_email: "",
  admin_phone: "",
};

function toFormValues(company: Agent): CompanyFormValues {
  return {
    company_name: company.company_name || company.display_label,
    slug: company.slug || "",
    phone: company.phone || "",
    email: company.email || "",
    address: company.address || "",
    bio: company.bio || "",
    is_verified: company.is_verified,
    is_active: company.is_active ?? true,
    admin_username: company.admin?.username || "",
    admin_email: company.admin?.email || "",
    admin_phone: company.admin?.phone || "",
    admin_password: "",
  };
}

const nameOf = (c: Agent) => c.company_name || c.display_label || "?";

export default function DashboardCompaniesPage() {
  const { user } = useAuth();
  const portal = usePortal();
  const isStaff = Boolean(user?.is_staff);

  const [companies, setCompanies] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | undefined>();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Agent | null>(null);
  const [values, setValues] = useState<CompanyFormValues>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof CompanyFormValues, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [clearAvatar, setClearAvatar] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (isStaff) {
        setCompanies(await fetchManageCompanies({ search: query || undefined, status: statusFilter as "active" | "inactive" | undefined }));
      } else {
        const data = await fetchAgents({ agent_type: "organization", search: query || undefined, page: 1 });
        setCompanies(data.results);
      }
    } catch {
      toast.error("Компаниуд ачаалахад алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  }, [isStaff, query, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const set = <K extends keyof CompanyFormValues>(key: K, value: CompanyFormValues[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const openForm = (company: Agent | null) => {
    setEditing(company);
    setValues(company ? toFormValues(company) : EMPTY);
    setErrors({});
    setLogoFile(null);
    setClearAvatar(false);
    setLogoPreview(company?.avatar_url || null);
    setOpen(true);
  };

  const validate = () => {
    const e: typeof errors = {};
    const hasAdmin = Boolean(editing?.admin);
    if (!values.company_name.trim()) e.company_name = "Нэр оруулна уу";
    if (values.email && !/^\S+@\S+\.\S+$/.test(values.email.trim())) e.email = "Имэйл буруу байна";
    if (!hasAdmin && !values.admin_username.trim()) e.admin_username = "Admin нэр оруулна уу";
    if (!hasAdmin && !values.admin_password) e.admin_password = "Нууц үг оруулна уу";
    else if (values.admin_password && values.admin_password.length < 6)
      e.admin_password = "Хамгийн багадаа 6 тэмдэгт";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload: AgentCompanyPayload = {
        company_name: values.company_name.trim(),
        slug: values.slug.trim(),
        phone: values.phone.trim(),
        email: values.email.trim(),
        address: values.address.trim(),
        bio: values.bio.trim(),
        is_verified: values.is_verified,
        is_active: values.is_active,
        clear_avatar: clearAvatar && !logoFile,
        admin_username: values.admin_username.trim(),
        admin_password: values.admin_password,
        admin_email: values.admin_email.trim(),
        admin_phone: values.admin_phone.trim(),
      };
      if (editing) {
        await updateManageCompany(editing.id, payload, logoFile);
        toast.success("Компани шинэчлэгдлээ");
      } else {
        await createManageCompany(payload, logoFile);
        toast.success("Компани болон company admin үүслээ");
      }
      setOpen(false);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Хадгалахад алдаа гарлаа"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async (company: Agent) => {
    try {
      await deleteManageCompany(company.id);
      toast.success("Компани идэвхгүй боллоо");
      await load();
    } catch {
      toast.error("Идэвхгүй болгоход алдаа гарлаа");
    }
  };

  const pickLogo = (file?: File) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Logo хамгийн ихдээ 8MB байх ёстой");
      return;
    }
    setLogoFile(file);
    setClearAvatar(false);
    setLogoPreview(URL.createObjectURL(file));
  };

  const columns: Column<Agent>[] = [
    {
      key: "name",
      header: "Компани",
      cell: (r) => (
        <div className="flex min-w-0 items-center gap-2">
          <Avatar className="size-7 rounded-md">
            {r.avatar_url ? <AvatarImage src={r.avatar_url} alt={nameOf(r)} /> : null}
            <AvatarFallback className="rounded-md text-[10px]">{nameOf(r).slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <Link href={portalPath(portal.basePath, `companies/${r.id}`)} className="block truncate font-medium text-primary hover:underline">
              {nameOf(r)}
            </Link>
            {r.address ? <p className="max-w-64 truncate text-[11px] text-muted-foreground">{r.address}</p> : null}
          </div>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Холбоо барих",
      cell: (r) => (
        <div className="leading-tight">
          <p>{r.phone || "—"}</p>
          <p className="max-w-48 truncate text-[11px] text-muted-foreground">{r.email || "—"}</p>
        </div>
      ),
    },
    {
      key: "admin",
      header: "Admin",
      cell: (r) =>
        r.admin?.username ? (
          <div className="leading-tight">
            <p className="font-medium">{r.admin.username}</p>
            <p className="max-w-40 truncate text-[11px] text-muted-foreground">{r.admin.email || "—"}</p>
          </div>
        ) : (
          <Badge variant="warning">Admin байхгүй</Badge>
        ),
    },
    { key: "members", header: "Агент", align: "right", cell: (r) => <span className="tabular-nums">{r.member_count ?? "—"}</span> },
    { key: "props", header: "Зар", align: "right", cell: (r) => <span className="tabular-nums">{r.property_count ?? "—"}</span> },
    {
      key: "status",
      header: "Төлөв",
      cell: (r) => (
        <div className="flex flex-wrap gap-1">
          {r.is_verified ? <Badge variant="info">Баталгаажсан</Badge> : <Badge variant="muted">Бүртгэлтэй</Badge>}
          {isStaff ? (
            r.is_active === false ? <Badge variant="muted">Идэвхгүй</Badge> : <Badge variant="success">Идэвхтэй</Badge>
          ) : null}
        </div>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) =>
        isStaff ? (
          <div className="flex justify-end gap-0.5">
            <Button size="icon-sm" variant="ghost" aria-label="Засах" onClick={() => openForm(r)}>
              <Pencil />
            </Button>
            <ConfirmButton
              title="Компани идэвхгүй болгох"
              description={`«${nameOf(r)}» компанийг идэвхгүй болгох уу?`}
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
        ) : (
          <Link href={portalPath(portal.basePath, `companies/${r.id}`)} className="text-xs text-primary hover:underline">
            Дэлгэрэнгүй
          </Link>
        ),
    },
  ];

  const hasAdmin = Boolean(editing?.admin);

  return (
    <div>
      <PageHeader
        title="Компаниуд"
        description={
          isStaff
            ? "Агент компанийн нэр, logo, танилцуулга, холбоо барих мэдээлэл болон admin эрх"
            : "Платформ дээрх байгууллага, агентлаг"
        }
        actions={
          isStaff ? (
            <Button size="sm" onClick={() => openForm(null)}>
              <Plus /> Шинэ компани
            </Button>
          ) : null
        }
      />

      <DataTable
        columns={columns}
        rows={companies}
        rowKey={(r) => r.id}
        loading={loading}
        emptyText="Компани олдсонгүй"
        toolbar={
          <>
            <SearchInput value={query} onSearch={setQuery} placeholder="Компани хайх..." />
            {isStaff ? (
              <FilterSelect
                placeholder="Төлөв"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "active", label: "Идэвхтэй" },
                  { value: "inactive", label: "Идэвхгүй" },
                ]}
              />
            ) : null}
            <span className="ml-auto text-xs text-muted-foreground">{companies.length} компани</span>
          </>
        }
      />

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>{editing ? `Компани засах · ${nameOf(editing)}` : "Шинэ компани"}</SheetTitle>
            <SheetDescription>Шаардлагатай талбарыг * тэмдэглэсэн.</SheetDescription>
          </SheetHeader>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex size-16 items-center justify-center overflow-hidden rounded-lg border border-dashed bg-muted/40">
                {logoPreview && !clearAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoPreview} alt="Logo" className="size-full object-cover" />
                ) : (
                  <Building2 className="size-6 text-muted-foreground" />
                )}
              </div>
              <div className="space-y-1">
                <div className="flex gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
                    <ImagePlus /> Logo сонгох
                  </Button>
                  {logoPreview && !clearAvatar ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() => {
                        setLogoFile(null);
                        setLogoPreview(null);
                        setClearAvatar(true);
                      }}
                    >
                      <Trash2 /> Устгах
                    </Button>
                  ) : null}
                </div>
                <p className="text-[11px] text-muted-foreground">PNG, JPG, WEBP, GIF · хамгийн ихдээ 8MB</p>
                <input
                  ref={fileRef}
                  type="file"
                  hidden
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(e) => {
                    pickLogo(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Компанийн нэр" required error={errors.company_name}>
                <Input
                  value={values.company_name}
                  placeholder="RE/MAX HUB"
                  onChange={(e) => set("company_name", e.target.value)}
                  aria-invalid={Boolean(errors.company_name)}
                />
              </Field>
              <Field label="Slug" hint="Хоосон бол нэрээс автоматаар үүснэ">
                <Input value={values.slug} placeholder="remax-hub" onChange={(e) => set("slug", e.target.value)} />
              </Field>
            </div>
            <Field label="Танилцуулга" hint="Компанийн богино танилцуулга">
              <Textarea rows={3} value={values.bio} onChange={(e) => set("bio", e.target.value)} />
            </Field>
            <Field label="Хаяг / байршил">
              <Textarea rows={2} value={values.address} onChange={(e) => set("address", e.target.value)} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Утас">
                <Input value={values.phone} placeholder="7711-2000" onChange={(e) => set("phone", e.target.value)} />
              </Field>
              <Field label="Имэйл" error={errors.email}>
                <Input
                  value={values.email}
                  placeholder="hub@remax.mn"
                  onChange={(e) => set("email", e.target.value)}
                  aria-invalid={Boolean(errors.email)}
                />
              </Field>
            </div>

            <div className="divide-y rounded-lg border">
              {(
                [
                  ["is_verified", "Баталгаажсан", "Нийтийн хуудсанд баталгаажсан тэмдэг харагдана"],
                  ["is_active", "Идэвхтэй", "Идэвхгүй компани жагсаалтад харагдахгүй"],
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

            <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
              <div>
                <p className="text-[13px] font-semibold">Company admin эрх</p>
                <p className="text-[11px] text-muted-foreground">
                  {hasAdmin
                    ? "Нууц үгийг хоосон үлдээвэл өөрчлөгдөхгүй. Admin урилгын код үүсгэж агентуудаа урина."
                    : "Компани бүртгэхэд admin хэрэглэгч үүснэ. Энэ эрхээр урилгын код үүсгэнэ."}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Admin хэрэглэгчийн нэр" required={!hasAdmin} error={errors.admin_username}>
                  <Input
                    value={values.admin_username}
                    placeholder="remax_admin"
                    autoComplete="off"
                    onChange={(e) => set("admin_username", e.target.value)}
                    aria-invalid={Boolean(errors.admin_username)}
                  />
                </Field>
                <Field
                  label={hasAdmin ? "Шинэ нууц үг (сонголттой)" : "Admin нууц үг"}
                  required={!hasAdmin}
                  error={errors.admin_password}
                >
                  <Input
                    type="password"
                    value={values.admin_password}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    onChange={(e) => set("admin_password", e.target.value)}
                    aria-invalid={Boolean(errors.admin_password)}
                  />
                </Field>
                <Field label="Admin имэйл">
                  <Input
                    value={values.admin_email}
                    placeholder="admin@company.mn"
                    onChange={(e) => set("admin_email", e.target.value)}
                  />
                </Field>
                <Field label="Admin утас">
                  <Input
                    value={values.admin_phone}
                    placeholder="9911-0000"
                    onChange={(e) => set("admin_phone", e.target.value)}
                  />
                </Field>
              </div>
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
