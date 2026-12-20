import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** API алдааны хариунаас хэрэглэгчид харуулах эхний мессежийг гаргана. */
export function apiErrorMessage(err: unknown, fallback = "Алдаа гарлаа"): string {
  const data =
    err && typeof err === "object" && "response" in err
      ? (err as { response?: { data?: unknown } }).response?.data
      : undefined;
  if (typeof data === "string" && data.length < 300) return data;
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (typeof d.detail === "string") return d.detail;
    for (const v of Object.values(d)) {
      if (Array.isArray(v) && typeof v[0] === "string") return v[0];
      if (typeof v === "string") return v;
    }
  }
  return fallback;
}
