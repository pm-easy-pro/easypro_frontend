export type PortalHost = "main" | "agent" | "company" | "dashboard";

const DEFAULTS = {
  main: process.env.NEXT_PUBLIC_MAIN_ORIGIN || "https://easypro.mn",
  agent: process.env.NEXT_PUBLIC_AGENT_ORIGIN || "https://agent.easypro.mn",
  company: process.env.NEXT_PUBLIC_COMPANY_ORIGIN || "https://company.easypro.mn",
  dashboard: process.env.NEXT_PUBLIC_DASHBOARD_ORIGIN || "https://dashboard.easypro.mn",
};

function developmentBase(): string | null {
  if (process.env.NODE_ENV !== "development") return null;
  if (typeof window !== "undefined") {
    const { protocol, hostname, port } = window.location;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return `${protocol}//${hostname}${port ? `:${port}` : ""}`;
    }
    return null;
  }
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
}

export function getPortalOrigin(portal: PortalHost): string {
  const base = developmentBase();
  // Local: path prefixes on one dev server, not production subdomains
  if (base) {
    if (portal === "main") return base;
    if (portal === "agent") return `${base}/portal/agent`;
    if (portal === "company") return `${base}/agent`;
    if (portal === "dashboard") return `${base}/dashboard`;
  }
  return DEFAULTS[portal];
}

export function getPortalFromHost(host: string): PortalHost {
  const h = host.split(":")[0].toLowerCase();
  if (h.startsWith("agent.")) return "agent";
  if (h.startsWith("company.")) return "company";
  if (h.startsWith("dashboard.")) return "dashboard";
  return "main";
}

/** Absolute URL on the public main site (easypro.mn), e.g. post-property flow */
export function getMainSiteUrl(path = "/") {
  const origin = getPortalOrigin("main").replace(/\/$/, "");
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${origin}${normalized}`;
}

/** Agent portal lives on the main site: /portal/agent */
export function getAgentPortalUrl(path = "/") {
  const origin = getPortalOrigin("main").replace(/\/$/, "");
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const suffix = normalized === "/" ? "" : normalized;
  return `${origin}/portal/agent${suffix}`;
}

/** Company portal — company.easypro.mn (local: /agent) */
export function getCompanyPortalUrl(path = "/") {
  const origin = getPortalOrigin("company").replace(/\/$/, "");
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${origin}${normalized}`;
}
