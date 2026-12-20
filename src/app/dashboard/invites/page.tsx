"use client";

import { Check, Copy, Loader2, Plus, Power, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { ConfirmButton } from "@/components/erp/ConfirmButton";
import { DataTable, type Column } from "@/components/erp/DataTable";
import { Field } from "@/components/erp/Field";
import { FilterSelect } from "@/components/erp/FilterSelect";
import { PageHeader } from "@/components/erp/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  acceptMembership,
  createInviteCode,
  deactivateInviteCode,
  denyMembership,
  fetchInviteCodes,
  fetchMembershipRequests,
  updateInviteCode,
} from "@/lib/api";
import { apiErrorMessage } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import type { Agent, InviteCode } from "@/types";

type RequestStatus = "pending" | "approved" | "denied" | "all";

const fmtDate = (v?: string | null) => (v ? new Date(v).toLocaleDateString("mn-MN") : "");
const agentName = (a: Agent) => [a.title, a.display_name || a.display_label].filter(Boolean).join(" ");

export default function DashboardInvitesPage() {
  const { user } = useAuth();
  const canManage = Boolean(user?.is_company_admin || user?.is_staff);

  const [tab, setTab] = useState("requests");
  const [invites, setInvites] = useState<InviteCode[]>([]);
  const [requests, setRequests] = useState<Agent[]>([]);
  const [requestStatus, setRequestStatus] = useState<RequestStatus>("pending");
  const [loadingInvites, setLoadingInvites] = useState(false);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [actionId, setActionId] = useState<number | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [note, setNote] = useState("");
  const [unlimited, setUnlimited] = useState(true);
  const [maxUses, setMaxUses] = useState("10");
  const [submitting, setSubmitting] = useState(false);

  const loadInvites = useCallback(async () => {
    if (!canManage) return;
    setLoadingInvites(true);
    try {
      setInvites(await fetchInviteCodes());
    } catch {
      toast.error("Урилгын кодууд ачаалахад алдаа гарлаа");
    } finally {
      setLoadingInvites(false);
    }
  }, [canManage]);

  const loadRequests = useCallback(async () => {
    if (!canManage) return;
    setLoadingRequests(true);
    try {
      setRequests(await fetchMembershipRequests(requestStatus));
    } catch {
      toast.error("Бүртгэлийн хүсэлт ачаалахад алдаа гарлаа");
    } finally {
      setLoadingRequests(false);
    }
  }, [canManage, requestStatus]);

  useEffect(() => {
    if (!canManage) return;
    if (tab === "codes") void loadInvites();
    else void loadRequests();
  }, [tab, canManage, loadInvites, loadRequests]);

  const openCreate = () => {
    setNote("");
    setUnlimited(true);
    setMaxUses("10");
    setCreateOpen(true);
  };

  const handleCreate = async () => {
    const n = Number(maxUses);
    if (!unlimited && (!Number.isInteger(n) || n < 1)) {
      toast.warning("Хамгийн их ашиглалтыг 1-ээс их бүхэл тоогоор оруулна уу");
      return;
    }
    setSubmitting(true);
    try {
      const created = await createInviteCode({ note: note.trim(), max_uses: unlimited ? null : n });
      toast.success(`Урилгын код үүслээ: ${created.code}`);
      setCreateOpen(false);
      await loadInvites();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Урилгын код үүсгэхэд алдаа гарлаа"));
    } finally {
      setSubmitting(false);
    }
  };

  const copyCode = async (code: string) => {
    const url = `${window.location.origin}/login?invite=${encodeURIComponent(code)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Урилгын холбоос хуулагдлаа");
    } catch {
      toast.info(url);
    }
  };

  const review = async (agent: Agent, action: "accept" | "deny") => {
    setActionId(agent.id);
    try {
      const res = action === "accept" ? await acceptMembership(agent.id) : await denyMembership(agent.id);
      toast.success(res.message);
      await loadRequests();
    } catch {
      toast.error(action === "accept" ? "Зөвшөөрөхөд алдаа гарлаа" : "Татгалзахад алдаа гарлаа");
    } finally {
      setActionId(null);
    }
  };

  const inviteColumns: Column<InviteCode>[] = [
    {
      key: "code",
      header: "Код",
      cell: (r) => (
        <div className="flex items-center gap-1">
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[13px] font-semibold tracking-wide">
            {r.code}
          </code>
          <Button size="icon-sm" variant="ghost" aria-label="Холбоос хуулах" onClick={() => void copyCode(r.code)}>
            <Copy />
          </Button>
        </div>
      ),
    },
    { key: "org", header: "Компани", cell: (r) => <span className="block max-w-48 truncate">{r.organization_name || "—"}</span> },
    {
      key: "uses",
      header: "Ашиглалт",
      align: "right",
      cell: (r) => <span className="tabular-nums">{r.uses_count} / {r.max_uses ?? "∞"}</span>,
    },
    { key: "note", header: "Тэмдэглэл", cell: (r) => <span className="block max-w-56 truncate">{r.note || "—"}</span> },
    {
      key: "status",
      header: "Төлөв",
      cell: (r) => (r.is_redeemable ? <Badge variant="success">Идэвхтэй</Badge> : <Badge variant="muted">Идэвхгүй</Badge>),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <div className="flex items-center justify-end gap-1">
          <Switch
            aria-label="Идэвхтэй эсэх"
            checked={r.is_active}
            onCheckedChange={async (checked) => {
              try {
                await updateInviteCode(r.id, { is_active: checked });
                await loadInvites();
              } catch {
                toast.error("Төлөв солиход алдаа гарлаа");
              }
            }}
          />
          <ConfirmButton
            title="Урилгын код идэвхгүй болгох"
            description={`«${r.code}» кодыг идэвхгүй болгох уу?`}
            destructive
            onConfirm={async () => {
              try {
                await deactivateInviteCode(r.id);
                toast.success("Код идэвхгүй боллоо");
                await loadInvites();
              } catch {
                toast.error("Идэвхгүй болгоход алдаа гарлаа");
              }
            }}
          >
            <Button size="icon-sm" variant="ghost" aria-label="Идэвхгүй болгох" className="text-destructive hover:text-destructive">
              <Power />
            </Button>
          </ConfirmButton>
        </div>
      ),
    },
  ];

  const requestColumns: Column<Agent>[] = [
    {
      key: "agent",
      header: "Агент",
      cell: (r) => (
        <div className="leading-tight">
          <p className="font-medium">{agentName(r)}</p>
          <p className="text-[11px] text-muted-foreground">@{r.username || "—"}</p>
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
      key: "invite",
      header: "Урилгын код",
      cell: (r) => (r.invite_code ? <code className="rounded bg-muted px-1 font-mono text-xs">{r.invite_code}</code> : "—"),
    },
    { key: "date", header: "Огноо", cell: (r) => <span className="tabular-nums">{fmtDate(r.created_at) || "—"}</span> },
    {
      key: "status",
      header: "Төлөв",
      cell: (r) =>
        r.membership_status === "approved" ? (
          <Badge variant="success">Зөвшөөрсөн</Badge>
        ) : r.membership_status === "denied" ? (
          <Badge variant="destructive">Татгалзсан</Badge>
        ) : (
          <Badge variant="warning">Хүлээгдэж буй</Badge>
        ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) =>
        r.membership_status === "pending" ? (
          <div className="flex justify-end gap-1">
            <Button size="xs" disabled={actionId === r.id} onClick={() => void review(r, "accept")}>
              {actionId === r.id ? <Loader2 className="animate-spin" /> : <Check />} Зөвшөөрөх
            </Button>
            <ConfirmButton
              title="Бүртгэл татгалзах"
              description={`«${r.display_name || r.display_label}»-ийн хүсэлтийг татгалзах уу?`}
              confirmLabel="Татгалзах"
              destructive
              onConfirm={() => review(r, "deny")}
            >
              <Button size="xs" variant="outline" className="text-destructive" disabled={actionId === r.id}>
                <X /> Татгалзах
              </Button>
            </ConfirmButton>
          </div>
        ) : (
          <span className="text-[11px] text-muted-foreground">
            {r.reviewed_by_username ? `${r.reviewed_by_username} · ${fmtDate(r.reviewed_at)}` : "—"}
          </span>
        ),
    },
  ];

  if (!canManage) {
    return (
      <div className="rounded-lg border bg-card p-4">
        <p className="font-semibold">Зөвшөөрөлгүй</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Урилга болон бүртгэл батлах эрх зөвхөн company admin эсвэл платформ админд байна.
        </p>
      </div>
    );
  }

  const tabs = (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList>
        <TabsTrigger value="requests">Бүртгэлийн хүсэлт</TabsTrigger>
        <TabsTrigger value="codes">Урилгын код</TabsTrigger>
      </TabsList>
    </Tabs>
  );

  return (
    <div>
      <PageHeader
        title="Урилга ба бүртгэл"
        description="Урилгын код үүсгэж, кодоор бүртгүүлсэн агентуудыг зөвшөөрөх эсвэл татгалзах"
        actions={
          tab === "codes" ? (
            <Button size="sm" onClick={openCreate}>
              <Plus /> Шинэ код
            </Button>
          ) : null
        }
      />

      {tab === "requests" ? (
        <DataTable
          columns={requestColumns}
          rows={requests}
          rowKey={(r) => r.id}
          loading={loadingRequests}
          emptyText="Хүсэлт байхгүй"
          toolbar={
            <>
              {tabs}
              <FilterSelect
                placeholder="Төлөв"
                value={requestStatus === "all" ? undefined : requestStatus}
                onChange={(v) => setRequestStatus((v as RequestStatus | undefined) ?? "all")}
                options={[
                  { value: "pending", label: "Хүлээгдэж буй" },
                  { value: "approved", label: "Зөвшөөрсөн" },
                  { value: "denied", label: "Татгалзсан" },
                ]}
              />
              <span className="ml-auto text-xs text-muted-foreground">{requests.length} хүсэлт</span>
            </>
          }
        />
      ) : (
        <DataTable
          columns={inviteColumns}
          rows={invites}
          rowKey={(r) => r.id}
          loading={loadingInvites}
          emptyText="Урилгын код байхгүй"
          toolbar={
            <>
              {tabs}
              <span className="ml-auto text-xs text-muted-foreground">{invites.length} код</span>
            </>
          }
        />
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Урилгын код үүсгэх</DialogTitle>
            <DialogDescription>Агентууд энэ кодоор танай компанид бүртгүүлэх хүсэлт илгээнэ.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Field label="Тэмдэглэл">
              <Input value={note} placeholder="Жишээ: 2026 Q1 onboarding" onChange={(e) => setNote(e.target.value)} />
            </Field>
            <label className="flex items-center justify-between rounded-md border px-3 py-2">
              <span className="text-[13px] font-medium">Хязгааргүй ашиглалт</span>
              <Switch checked={unlimited} onCheckedChange={setUnlimited} />
            </label>
            {!unlimited ? (
              <Field label="Хамгийн их ашиглалт" required>
                <Input type="number" min={1} value={maxUses} onChange={(e) => setMaxUses(e.target.value)} />
              </Field>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Болих
            </Button>
            <Button onClick={() => void handleCreate()} disabled={submitting}>
              {submitting ? <Loader2 className="animate-spin" /> : null}
              Үүсгэх
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
