"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  Banknote,
  ChevronDown,
  ChevronRight,
  CreditCard,
  ExternalLink,
  Gift,
  LayoutDashboard,
  List,
  LogOut,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Suspense, useMemo, useState } from "react";

import { EasyProLogoMark } from "@/components/layout/EasyProLogoMark";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { getPostPropertyHref } from "@/lib/auth-routes";
import { getMainSiteUrl } from "@/lib/portals";
import { PROPERTY_CATEGORIES } from "@/lib/property-categories";
import { cn } from "@/lib/utils";
import { portalPath, usePortal } from "@/providers/PortalProvider";
import { useAuth } from "@/providers/AuthProvider";

const SEGMENT_LABELS: Record<string, string> = {
  listings: "Зарууд",
  companies: "Компаниуд",
  agents: "Агентүүд",
  invites: "Урилга ба бүртгэл",
  subscription: "Багц ба төлбөр",
  orders: "Төлбөрүүд",
  packages: "Багцууд",
  profile: "Профайл",
};

type NavItem = { href: string; label: string; icon: LucideIcon; external?: boolean; sub?: "listings" };

/** "Зарууд" цэсний дэд холбоосууд: query параметрээр зарын жагсаалтыг шүүнэ. */
const LISTING_VIEWS: { key: string; label: string; query: string }[] = [
  { key: "all", label: "Бүх зар", query: "" },
  { key: "internal", label: "Дотоод", query: "internal=1" },
  { key: "old", label: "1 сар болсон", query: "older=30" },
  ...PROPERTY_CATEGORIES.map((c) => ({ key: c.value, label: c.label, query: `type=${c.value}` })),
];

function activeListingView(params: URLSearchParams | null) {
  if (!params) return "all";
  if (params.get("internal") === "1") return "internal";
  if (params.get("older")) return "old";
  return params.get("type") || "all";
}

const navLinkClass =
  "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] font-medium text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-white focus-visible:bg-sidebar-accent";

function ListingSubNav({ base, onNavigate }: { base: string; onNavigate: () => void }) {
  const params = useSearchParams();
  const active = activeListingView(params);
  return (
    <div className="ml-[17px] space-y-px border-l border-sidebar-border py-0.5 pl-2">
      {LISTING_VIEWS.map((v, i) => (
        <div key={v.key}>
          {i === 3 ? <div className="my-1 h-px bg-sidebar-border" /> : null}
          <Link
            href={v.query ? `${base}?${v.query}` : base}
            onClick={onNavigate}
            className={cn(
              navLinkClass,
              "h-7 text-[12.5px] font-normal",
              v.key === active && "bg-sidebar-accent font-medium text-white",
            )}
          >
            {v.label}
          </Link>
        </div>
      ))}
    </div>
  );
}
type NavGroup = { label: string; items: NavItem[] };

function isExternal(href: string) {
  return href.startsWith("http://") || href.startsWith("https://");
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const rawPathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const portal = usePortal();
  // dashboard.easypro.mn / company.easypro.mn дээр middleware "/" → "/dashboard" гэж
  // rewrite хийдэг тул browser-ын зам угтваргүй ирж болно. Дотоод зам руу хөрвүүлнэ.
  const pathname = rawPathname.startsWith(portal.basePath)
    ? rawPathname
    : rawPathname === "/"
      ? portal.basePath
      : `${portal.basePath}${rawPathname}`;

  const [listingsOpen, setListingsOpen] = useState(() => pathname.includes("/listings"));
  const isStaff = Boolean(user?.is_staff);
  const isOrg = user?.agent_profile?.agent_type === "organization";
  const isCompanyAdmin = Boolean(user?.is_company_admin) || isOrg;
  const hasAgent = Boolean(user?.agent_profile);
  const postPropertyHref = getPostPropertyHref();

  const groups = useMemo<NavGroup[]>(() => {
    const p = portal.basePath;
    const main: NavItem[] = [
      { href: p, label: "Тойм", icon: LayoutDashboard },
      { href: portalPath(p, "listings"), label: "Зарууд", icon: List, sub: "listings" },
    ];
    const org: NavItem[] = [];
    const billing: NavItem[] = [];

    if (portal.mode === "agent") {
      main.push({ href: portalPath(p, "profile"), label: "Профайл", icon: User });
      billing.push({ href: portalPath(p, "subscription"), label: "Багц ба төлбөр", icon: CreditCard });
    } else {
      if (portal.mode === "staff" && isStaff) {
        org.push({ href: portalPath(p, "companies"), label: "Компаниуд", icon: Building2 });
      }
      if (isStaff || isCompanyAdmin) {
        org.push({ href: portalPath(p, "agents"), label: "Агентүүд", icon: Users });
        org.push({ href: portalPath(p, "invites"), label: "Урилга ба бүртгэл", icon: Gift });
      }
      if (hasAgent) {
        billing.push({ href: portalPath(p, "subscription"), label: "Багц ба төлбөр", icon: CreditCard });
      }
      if (portal.mode === "staff" && isStaff) {
        billing.push({ href: portalPath(p, "orders"), label: "Төлбөрүүд", icon: Banknote });
        billing.push({ href: portalPath(p, "packages"), label: "Багцууд", icon: Package });
      }
    }

    return [
      { label: "Үндсэн", items: main },
      { label: "Байгууллага", items: org },
      { label: "Төлбөр", items: billing },
    ].filter((g) => g.items.length);
  }, [hasAgent, isStaff, isCompanyAdmin, portal.basePath, portal.mode]);

  const activeHref = useMemo(() => {
    const all = groups.flatMap((g) => g.items);
    const exact = all.find((item) => pathname === item.href);
    if (exact) return exact.href;
    const prefix = all
      .filter((item) => item.href !== portal.basePath && pathname.startsWith(`${item.href}/`))
      .sort((a, b) => b.href.length - a.href.length)[0];
    return prefix?.href ?? portal.basePath;
  }, [groups, pathname, portal.basePath]);

  const crumb = useMemo(() => {
    if (pathname === portal.basePath) return null;
    const segments = pathname.replace(`${portal.basePath}/`, "").split("/");
    return {
      section: SEGMENT_LABELS[segments[0]] ?? segments[0],
      sectionHref: portalPath(portal.basePath, segments[0]),
      detail: segments[1] ? `#${segments[1]}` : null,
    };
  }, [pathname, portal.basePath]);

  const roleLabel =
    portal.mode === "company"
      ? "Компанийн админ"
      : portal.mode === "agent"
        ? "Агент"
        : isStaff
          ? "Системийн админ"
          : hasAgent
            ? "Агент"
            : "Хэрэглэгч";
  const displayName =
    user?.agent_profile?.company_name || user?.agent_profile?.display_label || user?.username || "";

  const go = (href: string) => {
    setMobileOpen(false);
    if (isExternal(href)) window.location.assign(href);
    else router.push(href);
  };

  const nav = (compact: boolean) => (
    <nav className="flex flex-1 flex-col gap-3 overflow-y-auto px-2 py-3">
      {groups.map((group) => (
        <div key={group.label} className="space-y-0.5">
          {!compact && (
            <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
              {group.label}
            </p>
          )}
          {group.items.map((item) => {
            const active = item.href === activeHref;
            const Icon = item.icon;
            const hasSub = item.sub === "listings" && !compact;
            const link = (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (hasSub) setListingsOpen(true);
                  setMobileOpen(false);
                }}
                className={cn(
                  navLinkClass,
                  active && (hasSub ? "text-white" : "bg-sidebar-accent text-white"),
                  compact && "justify-center px-0",
                  hasSub && "flex-1",
                )}
              >
                <Icon className="size-4 shrink-0" />
                {!compact && <span className="truncate">{item.label}</span>}
              </Link>
            );
            if (compact) {
              return (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>{link}</TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              );
            }
            if (!hasSub) return link;
            return (
              <div key={item.href}>
                <div className="flex items-center gap-0.5">
                  {link}
                  <button
                    type="button"
                    aria-label={listingsOpen ? "Хураах" : "Задлах"}
                    aria-expanded={listingsOpen}
                    onClick={() => setListingsOpen((v) => !v)}
                    className="flex size-8 shrink-0 items-center justify-center rounded-md text-sidebar-foreground/70 outline-none hover:bg-sidebar-accent hover:text-white focus-visible:bg-sidebar-accent"
                  >
                    <ChevronDown className={cn("size-3.5 transition-transform", !listingsOpen && "-rotate-90")} />
                  </button>
                </div>
                {listingsOpen ? (
                  <Suspense fallback={null}>
                    <ListingSubNav base={item.href} onNavigate={() => setMobileOpen(false)} />
                  </Suspense>
                ) : null}
              </div>
            );
          })}
        </div>
      ))}
    </nav>
  );

  const sidebarBody = (compact: boolean) => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div
        className={cn(
          "flex h-11 shrink-0 items-center gap-2 border-b border-sidebar-border px-3",
          compact && "justify-center px-0",
        )}
      >
        <EasyProLogoMark className="h-6 w-6" />
        {!compact && <span className="text-sm font-bold text-white">EasyPro</span>}
        {!compact && (
          <span className="ml-auto rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/70">
            {portal.homeLabel}
          </span>
        )}
      </div>
      <div className={cn("px-2 pt-3", compact && "flex justify-center")}>
        <Button
          size={compact ? "icon" : "default"}
          className="w-full bg-amber-400 font-semibold text-slate-900 hover:bg-amber-300"
          onClick={() => go(postPropertyHref)}
        >
          <Plus />
          {!compact && "Зар нэмэх"}
        </Button>
      </div>
      {nav(compact)}
      {!compact && (
        <div className="border-t border-sidebar-border px-3 py-2.5">
          <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/50">{roleLabel}</p>
          <p className="truncate text-xs font-medium text-white">{displayName}</p>
        </div>
      )}
    </div>
  );

  return (
    <TooltipProvider delayDuration={200}>
      <div data-portal-shell className="erp min-h-screen bg-slate-50 text-foreground">
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-40 hidden transition-[width] duration-200 lg:block",
            collapsed ? "w-14" : "w-56",
          )}
        >
          {sidebarBody(collapsed)}
        </aside>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-60 border-0 p-0">
            <SheetTitle className="sr-only">Цэс</SheetTitle>
            {sidebarBody(false)}
          </SheetContent>
        </Sheet>

        <div className={cn("transition-[padding] duration-200", collapsed ? "lg:pl-14" : "lg:pl-56")}>
          <header className="sticky top-0 z-30 flex h-11 items-center gap-2 border-b bg-white/95 px-3 backdrop-blur">
            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Цэс нээх"
            >
              <Menu />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden lg:inline-flex"
              onClick={() => setCollapsed((v) => !v)}
              aria-label="Цэс хураах"
            >
              {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
            </Button>
            <nav className="flex min-w-0 items-center gap-1 text-[13px] text-muted-foreground">
              <Link href={portal.basePath} className="hover:text-foreground">
                {portal.homeLabel}
              </Link>
              {crumb ? (
                <>
                  <ChevronRight className="size-3.5" />
                  <Link
                    href={crumb.sectionHref}
                    className={cn("truncate hover:text-foreground", !crumb.detail && "text-foreground")}
                  >
                    {crumb.section}
                  </Link>
                  {crumb.detail ? (
                    <>
                      <ChevronRight className="size-3.5" />
                      <span className="text-foreground">{crumb.detail}</span>
                    </>
                  ) : null}
                </>
              ) : (
                <>
                  <ChevronRight className="size-3.5" />
                  <span className="text-foreground">Тойм</span>
                </>
              )}
            </nav>

            <div className="ml-auto flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => window.location.assign(getMainSiteUrl("/"))}>
                <ExternalLink />
                <span className="hidden sm:inline">Вэбсайт</span>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-muted"
                  >
                    <Avatar className="size-6">
                      <AvatarFallback className="bg-primary text-[10px] text-white">
                        {(user?.username || "?").slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden max-w-40 truncate text-[13px] font-medium sm:inline">
                      {user?.username}
                    </span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel>
                    <span className="block text-foreground">{displayName}</span>
                    <span className="font-normal">{roleLabel}</span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => window.location.assign(getMainSiteUrl("/"))}>
                    <ExternalLink /> Вэбсайт руу
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => {
                      logout();
                      router.push(portal.loginPath);
                    }}
                  >
                    <LogOut /> Гарах
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="p-3 md:p-4">{children}</main>
        </div>
        <Toaster />
      </div>
    </TooltipProvider>
  );
}
