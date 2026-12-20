"use client";

import Link from "next/link";
import { KeyRound, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { DataTable, type Column } from "@/components/erp/DataTable";
import { Field } from "@/components/erp/Field";
import { FilterSelect } from "@/components/erp/FilterSelect";
import { PageHeader } from "@/components/erp/PageHeader";
import { SearchInput } from "@/components/erp/SearchInput";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { fetchManageAgents, staffSetAgentPin } from "@/lib/api";
import { apiErrorMessage } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { portalPath, usePortal } from "@/providers/PortalProvider";
import type { Agent } from "@/types";

type MembershipFilter = "pending" | "approved" | "denied";

const agentName = (a: Agent) => [a.title, a.display_name || a.display_label].filter(Boolean).join(" ");

function MembershipBadge({ agent }: { agent: Agent }) {
  if (agent.membership_status === "pending") return <Badge variant="warning">Хүлээгдэж буй</Badge>;
  if (agent.membership_status === "denied") return <Badge variant="destructive">Татгалзсан</Badge>;
  return agent.is_verified ? <Badge variant="info">Зөвшөөрсөн</Badge> : <Badge variant="success">Идэвхтэй</Badge>;
}

export default function DashboardAgentsPage() {
  const { user } = useAuth();
  const portal = usePortal();
  const isStaff = Boolean(user?.is_staff);
  const canManage = isStaff || Boolean(user?.is_company_admin);

  const [agents, setAgents] = useState<Agent[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);

  const [pinAgent, setPinAgent] = useState<Agent | null>(null);
  const [pin, setPin] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinSaving, setPinSaving] = useState(false);

  const load = useCallback(async () => {
    if (!canManage) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setAgents(
        await fetchManageAgents({
          search: query || undefined,
          membership_status: statusFilter as MembershipFilter | undefined,
        }),
      );
    } catch {
      toast.error("Агентууд ачаалахад алдаа гарлаа");
    } finally {
      setLoading(false);
    }
  }, [canManage, query, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const openPin = (agent: Agent) => {
    setPinAgent(agent);
    setPin("");
    setPinConfirm("");
    setPinError(null);
  };

  const savePin = async () => {
    if (!pinAgent) return;
    if (!/^\d{6}$/.test(pin)) return setPinError("6 оронтой тоо оруулна уу");
    if (pin !== pinConfirm) return setPinError("PIN таарахгүй байна");
    setPinSaving(true);
    try {
      const res = await staffSetAgentPin(pinAgent.id, { pin, pin_confirm: pinConfirm });
      toast.success(res.detail);
      setAgents((prev) =>
        prev.map((a) => (a.id === pinAgent.id ? { ...a, has_pin: true, pin_set_at: res.pin_set_at } : a)),
      );
      setPinAgent(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, "PIN хадгалахад алдаа гарлаа"));
    } finally {
      setPinSaving(false);
    }
  };

  const columns: Column<Agent>[] = [
    {
      key: "name",
      header: "Агент",
      cell: (r) => (
        <div className="flex min-w-0 items-center gap-2">
          <Avatar className="size-7">
            {r.avatar_url ? <AvatarImage src={r.avatar_url} alt={agentName(r)} /> : null}
            <AvatarFallback className="text-[10px]">{agentName(r).slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <Link href={portalPath(portal.basePath, `agents/${r.id}`)} className="block truncate font-medium text-primary hover:underline">
              {agentName(r)}
            </Link>
            {r.username ? <p className="text-[11px] text-muted-foreground">@{r.username}</p> : null}
          </div>
        </div>
      ),
    },
    {
      key: "org",
      header: "Компани",
      cell: (r) => <span className="block max-w-48 truncate">{r.organization_name || "—"}</span>,
    },
    { key: "phone", header: "Утас", cell: (r) => <span className="tabular-nums">{r.phone || "—"}</span> },
    {
      key: "pin",
      header: "PIN",
      cell: (r) => (r.has_pin ? <Badge variant="success">Тохируулсан</Badge> : <Badge variant="muted">Байхгүй</Badge>),
    },
    { key: "membership", header: "Гишүүнчлэл", cell: (r) => <MembershipBadge agent={r} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <div className="flex items-center justify-end gap-1">
          <Button size="xs" variant="outline" onClick={() => openPin(r)}>
            <KeyRound /> {r.has_pin ? "PIN солих" : "PIN тохируулах"}
          </Button>
          <Button size="xs" variant="ghost" asChild>
            <Link href={portalPath(portal.basePath, `agents/${r.id}`)}>Дэлгэрэнгүй</Link>
          </Button>
        </div>
      ),
    },
  ];

  if (!canManage) {
    return (
      <div className="rounded-lg border bg-card p-4">
        <p className="font-semibold">Зөвшөөрөлгүй</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Агент удирдах эрх зөвхөн системийн админ болон company admin-д байна. Та өөрийн зарыг «Зарууд» цэсээс
          удирдана.
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Агентууд"
        description={
          isStaff
            ? "Платформын бүх агент. PIN шууд тохируулах, солих боломжтой."
            : "Өөрийн компанийн агентууд. PIN тохируулах, солих боломжтой."
        }
      />

      <DataTable
        columns={columns}
        rows={agents}
        rowKey={(r) => r.id}
        loading={loading}
        emptyText="Агент олдсонгүй"
        toolbar={
          <>
            <SearchInput value={query} onSearch={setQuery} placeholder="Агент хайх..." />
            <FilterSelect
              placeholder="Гишүүнчлэл"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "approved", label: "Зөвшөөрсөн" },
                { value: "pending", label: "Хүлээгдэж буй" },
                { value: "denied", label: "Татгалзсан" },
              ]}
            />
            <span className="ml-auto text-xs text-muted-foreground">{agents.length} агент</span>
          </>
        }
      />

      <Dialog open={Boolean(pinAgent)} onOpenChange={(o) => !o && setPinAgent(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{pinAgent?.has_pin ? "Агентийн PIN солих" : "Агентийн PIN тохируулах"}</DialogTitle>
            <DialogDescription>
              SMS шаардлагагүй. Агент утас + энэ 6 оронтой PIN-ээр нэвтэрнэ.
            </DialogDescription>
          </DialogHeader>
          {pinAgent ? (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                void savePin();
              }}
            >
              <div className="rounded-md bg-muted/60 px-3 py-2 text-[13px]">
                <p className="font-medium">{agentName(pinAgent)}</p>
                <p className="text-[11px] text-muted-foreground">
                  Утас: {pinAgent.phone || "—"} · {pinAgent.has_pin ? "PIN тохируулсан" : "PIN байхгүй"}
                </p>
              </div>
              <Field label="Шинэ PIN" required>
                <Input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="••••••"
                  className="font-mono tracking-widest"
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value.replace(/\D/g, ""));
                    setPinError(null);
                  }}
                />
              </Field>
              <Field label="PIN дахин" required error={pinError}>
                <Input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="••••••"
                  className="font-mono tracking-widest"
                  value={pinConfirm}
                  onChange={(e) => {
                    setPinConfirm(e.target.value.replace(/\D/g, ""));
                    setPinError(null);
                  }}
                />
              </Field>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setPinAgent(null)}>
                  Болих
                </Button>
                <Button type="submit" disabled={pinSaving}>
                  {pinSaving ? <Loader2 className="animate-spin" /> : null}
                  {pinAgent.has_pin ? "PIN солих" : "PIN тохируулах"}
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
