"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function RedirectToMainLogin() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const next = searchParams.get("next");
    const qs = new URLSearchParams({ mode: "agent" });
    if (next) qs.set("next", next);
    router.replace(`/login?${qs.toString()}`);
  }, [router, searchParams]);

  return <div className="min-h-dvh bg-[#f4f6f9]" />;
}

export default function AgentPortalLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#f4f6f9]" />}>
      <RedirectToMainLogin />
    </Suspense>
  );
}
