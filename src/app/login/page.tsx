"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { message } from "antd";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Home,
  Loader2,
  Phone,
  Search,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";

import { CodeBoxes } from "@/components/auth/CodeBoxes";
import { EasyProLogoMark } from "@/components/layout/EasyProLogoMark";
import {
  agentPinResetSendOtp,
  agentPinSetupSendOtp,
  agentPinStatus,
  sendOtp,
} from "@/lib/api";
import { getPostAuthPath, getProfileSetupPath } from "@/lib/auth-routes";
import { getCompanyPortalUrl, getPortalOrigin } from "@/lib/portals";
import { useAuth } from "@/providers/AuthProvider";
import type { User } from "@/types";

/**
 * One entry point for everyone on the main site:
 *   phone → SMS code → (new users only) name → done
 * Approved individual agents are recognised by phone and asked for their PIN
 * instead of an SMS code, so nobody has to pick "user" or "agent" up front.
 */
type Step = "phone" | "otp" | "pin" | "pin-sms" | "name";
type PinSmsMode = "setup" | "reset";

type ApiError = {
  response?: {
    status?: number;
    data?: Record<string, unknown> & { detail?: string; retry_after?: number };
  };
};

function errorDetail(err: unknown, fallback: string) {
  const data = (err as ApiError)?.response?.data;
  if (!data) return fallback;
  if (typeof data.detail === "string") return data.detail;
  const first = Object.values(data).find(
    (v) => typeof v === "string" || (Array.isArray(v) && typeof v[0] === "string"),
  );
  if (typeof first === "string") return first;
  if (Array.isArray(first)) return String(first[0]);
  return fallback;
}

function formatPhone(p: string) {
  return p.length === 8 ? `${p.slice(0, 4)} ${p.slice(4)}` : p;
}

/** Only same-site relative paths are allowed as ?next= */
function safeNext(raw: string | null) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  if (raw.startsWith("/login") || raw.startsWith("/register")) return null;
  return raw;
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageContent />
    </Suspense>
  );
}

function LoginPageContent() {
  const {
    loginWithOtp,
    loginWithAgentPin,
    setupAgentPin,
    resetAgentPin,
    updateProfile,
    logout,
    user,
    loading,
  } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const invite = searchParams.get("invite");
  const next = safeNext(searchParams.get("next"));

  const [step, setStep] = useState<Step>("phone");
  const [pinSmsMode, setPinSmsMode] = useState<PinSmsMode>("setup");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [pin, setPin] = useState("");
  const [name, setName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [portalHint, setPortalHint] = useState<{ href: string; label: string } | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [debugCode, setDebugCode] = useState<string | null>(null);

  useEffect(() => {
    if (!cooldown) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const goAfterAuth = useCallback(
    (me: User) => {
      let dest = getPostAuthPath(me, { invite });
      if (next) {
        if (dest === "/") dest = next;
        else if (dest === "/portal/agent" && next.startsWith("/portal/agent")) dest = next;
      }
      if (dest.startsWith("http")) window.location.replace(dest);
      else router.replace(dest);
    },
    [invite, next, router],
  );

  // Signed in (on arrival or just now on this page): finish the flow.
  // New users without an invite stay here for the name step.
  const needsName = Boolean(
    user && user.profile_completed === false && !invite && !user.agent_profile,
  );
  useEffect(() => {
    if (loading || !user) return;
    if (user.profile_completed === false) {
      if (invite || user.agent_profile) router.replace(getProfileSetupPath(invite));
      return;
    }
    goAfterAuth(user);
  }, [loading, user, invite, router, goAfterAuth]);

  const resetMessages = () => {
    setError(null);
    setPortalHint(null);
  };

  const startCooldown = (sent: { debug_code?: string }) => {
    setCooldown(60);
    setDebugCode(sent.debug_code || null);
  };

  /* ---------- Step 1: phone ---------- */
  const submitPhone = async () => {
    resetMessages();
    if (phone.length !== 8) {
      setError("Утасны дугаар 8 оронтой байна");
      return;
    }
    setBusy(true);
    try {
      // Approved individual agents log in with their PIN (no SMS cost).
      let agent: Awaited<ReturnType<typeof agentPinStatus>> | null = null;
      try {
        agent = await agentPinStatus(phone);
      } catch {
        agent = null; // 404 → not an agent: regular SMS login
      }
      if (agent?.is_agent) {
        setDisplayName(agent.display_name || "");
        if (agent.has_pin) {
          setPin("");
          setStep("pin");
        } else {
          await startPinSms("setup");
        }
        return;
      }
      await requestOtp();
    } finally {
      setBusy(false);
    }
  };

  const requestOtp = async () => {
    try {
      const res = await sendOtp(phone);
      startCooldown(res);
      setCode("");
      setStep("otp");
    } catch (err) {
      const retry = (err as ApiError)?.response?.data?.retry_after;
      if (retry) {
        // A code was already sent a moment ago: let them type it.
        setCooldown(retry);
        setStep("otp");
        return;
      }
      setError(errorDetail(err, "SMS илгээхэд алдаа гарлаа. Дахин оролдоно уу."));
    }
  };

  /* ---------- Step 2a: SMS code ---------- */
  const verifyCode = async (value = code) => {
    if (value.length !== 6 || busy) return;
    resetMessages();
    setBusy(true);
    try {
      await loginWithOtp(phone, value);
      // The effect above takes it from here (name step or redirect).
    } catch (err) {
      const status = (err as ApiError)?.response?.status;
      const detail = errorDetail(err, "Код буруу байна");
      if (status === 403) {
        if (detail.includes("company")) {
          setPortalHint({ href: getCompanyPortalUrl("/login"), label: "Компанийн порталаар нэвтрэх" });
        } else if (detail.includes("dashboard")) {
          setPortalHint({ href: `${getPortalOrigin("dashboard")}/login`, label: "Админ самбараар нэвтрэх" });
        }
      }
      setError(detail);
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  const resendOtp = async () => {
    if (cooldown > 0 || busy) return;
    resetMessages();
    setBusy(true);
    try {
      const res = await sendOtp(phone);
      startCooldown(res);
      message.success("Шинэ код илгээлээ");
    } catch (err) {
      const retry = (err as ApiError)?.response?.data?.retry_after;
      if (retry) setCooldown(retry);
      setError(errorDetail(err, "Дахин илгээхэд алдаа гарлаа"));
    } finally {
      setBusy(false);
    }
  };

  /* ---------- Step 2b: agent PIN ---------- */
  const submitPin = async (value = pin) => {
    if (value.length !== 6 || busy) return;
    resetMessages();
    setBusy(true);
    try {
      await loginWithAgentPin(phone, value);
    } catch (err) {
      setError(errorDetail(err, "PIN буруу байна"));
      setPin("");
    } finally {
      setBusy(false);
    }
  };

  const startPinSms = async (mode: PinSmsMode) => {
    resetMessages();
    try {
      const sent =
        mode === "setup" ? await agentPinSetupSendOtp(phone) : await agentPinResetSendOtp(phone);
      startCooldown(sent);
    } catch (err) {
      const retry = (err as ApiError)?.response?.data?.retry_after;
      if (retry) setCooldown(retry);
      else {
        setError(errorDetail(err, "SMS илгээхэд алдаа гарлаа"));
        return;
      }
    }
    setPinSmsMode(mode);
    setCode("");
    setPin("");
    setStep("pin-sms");
  };

  const resendPinSms = async () => {
    if (cooldown > 0 || busy) return;
    setBusy(true);
    try {
      await startPinSms(pinSmsMode);
    } finally {
      setBusy(false);
    }
  };

  const submitPinSms = async (newPin = pin) => {
    if (code.length !== 6 || newPin.length !== 6 || busy) return;
    resetMessages();
    setBusy(true);
    const payload = { phone, code, pin: newPin, pin_confirm: newPin };
    try {
      if (pinSmsMode === "setup") await setupAgentPin(payload);
      else await resetAgentPin(payload);
      message.success("PIN хадгалагдлаа. Дараа нь энэ PIN-ээр нэвтэрнэ.");
    } catch (err) {
      setError(errorDetail(err, "Алдаа гарлаа"));
      setPin("");
    } finally {
      setBusy(false);
    }
  };

  /* ---------- Step 3 (new users): name ---------- */
  const submitName = async () => {
    const first = name.trim();
    resetMessages();
    if (!first) {
      setError("Нэрээ оруулна уу");
      return;
    }
    setBusy(true);
    try {
      const me = await updateProfile({ profile_type: "owner", first_name: first });
      message.success("Бүртгэл бэлэн боллоо");
      goAfterAuth(me);
    } catch (err) {
      setError(errorDetail(err, "Хадгалахад алдаа гарлаа"));
    } finally {
      setBusy(false);
    }
  };

  const backToPhone = () => {
    resetMessages();
    setStep("phone");
    setCode("");
    setPin("");
    setDebugCode(null);
  };

  // Signed-in and complete: we're redirecting.
  if (loading || (user && !needsName)) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-white">
        <Loader2 className="h-7 w-7 animate-spin text-[#183E95]" />
      </div>
    );
  }

  const heading: Record<Step, { title: string; subtitle: React.ReactNode }> = {
    phone: {
      title: "Нэвтрэх эсвэл бүртгүүлэх",
      subtitle: "Утасны дугаараа оруулаад SMS кодоор орно. Анх удаа бол бүртгэл автоматаар үүснэ.",
    },
    otp: {
      title: "SMS код оруулах",
      subtitle: (
        <>
          <span className="font-semibold text-slate-800">{formatPhone(phone)}</span> руу 6 оронтой код илгээлээ
        </>
      ),
    },
    pin: {
      title: displayName ? `Сайн байна уу, ${displayName}` : "Агент нэвтрэх",
      subtitle: "6 оронтой PIN кодоо оруулна уу",
    },
    "pin-sms": {
      title: pinSmsMode === "setup" ? "PIN тохируулах" : "PIN сэргээх",
      subtitle: (
        <>
          <span className="font-semibold text-slate-800">{formatPhone(phone)}</span> руу ирсэн SMS
          код, дараа нь шинэ PIN-ээ оруулна уу
        </>
      ),
    },
    name: {
      title: "Бараг боллоо!",
      subtitle: "Таныг юу гэж дуудах вэ? Зар, мессеж дээр энэ нэр харагдана.",
    },
  };

  const view: Step = needsName ? "name" : step === "name" ? "phone" : step;
  const { title, subtitle } = heading[view];
  const showBack = view === "otp" || view === "pin" || view === "pin-sms";

  return (
    <div className="grid min-h-dvh w-full lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <BrandPanel />

      <section className="flex min-h-dvh flex-col bg-white">
        {/* Mobile header: logo only, the form comes first on small screens */}
        <div className="flex items-center justify-between px-5 pt-5 sm:px-8 lg:hidden">
          <Link href="/" className="inline-flex items-center gap-2">
            <EasyProLogoMark className="h-9 w-9" />
            <span className="text-lg font-bold tracking-tight text-[#183E95]">EasyPro</span>
          </Link>
          <Link href="/properties" className="text-sm font-medium text-slate-500">
            Зар үзэх
          </Link>
        </div>

        <div className="flex flex-1 flex-col justify-center px-5 py-8 sm:px-10 lg:px-16">
          <div className="mx-auto w-full max-w-[400px]">
            {showBack ? (
              <button
                type="button"
                onClick={backToPhone}
                className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-[#183E95]"
              >
                <ArrowLeft className="h-4 w-4" />
                Дугаар солих
              </button>
            ) : null}

            <AnimatePresence mode="wait">
              <motion.div
                key={view}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                <h1 className="text-[28px] font-bold leading-tight tracking-tight text-slate-900">
                  {title}
                </h1>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-500">{subtitle}</p>

                <div className="mt-8">
                  {view === "phone" ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void submitPhone();
                      }}
                    >
                      <label htmlFor="phone" className="mb-2 block text-sm font-medium text-slate-700">
                        Утасны дугаар
                      </label>
                      <div
                        className={`flex h-14 items-center rounded-xl border bg-white px-4 transition focus-within:border-[#183E95] focus-within:ring-2 focus-within:ring-[#183E95]/20 ${
                          error ? "border-rose-300" : "border-slate-200"
                        }`}
                      >
                        <Phone className="h-5 w-5 shrink-0 text-slate-400" />
                        <span className="ml-3 select-none text-lg font-medium text-slate-400">+976</span>
                        <input
                          id="phone"
                          type="tel"
                          inputMode="numeric"
                          autoComplete="tel-national"
                          autoFocus
                          placeholder="9911 2233"
                          value={formatPhone(phone)}
                          onChange={(e) => {
                            let d = e.target.value.replace(/\D/g, "");
                            if (d.length > 8 && d.startsWith("976")) d = d.slice(3);
                            setPhone(d.slice(0, 8));
                            if (error) resetMessages();
                          }}
                          className="ml-2 h-full min-w-0 flex-1 bg-transparent font-mono text-lg tracking-wider text-slate-900 outline-none placeholder:text-slate-300"
                        />
                      </div>
                      <ErrorText error={error} />
                      <PrimaryButton busy={busy} disabled={phone.length !== 8}>
                        Үргэлжлүүлэх
                      </PrimaryButton>
                    </form>
                  ) : null}

                  {view === "otp" ? (
                    <div>
                      <CodeBoxes
                        ariaLabel="SMS код"
                        value={code}
                        onChange={(v) => {
                          setCode(v);
                          if (error) resetMessages();
                        }}
                        onComplete={(v) => void verifyCode(v)}
                        autoFocus
                        disabled={busy}
                        invalid={Boolean(error)}
                      />
                      <DebugCode code={debugCode} />
                      <ErrorText error={error} />
                      {portalHint ? (
                        <a
                          href={portalHint.href}
                          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#183E95] hover:underline"
                        >
                          {portalHint.label}
                          <ArrowRight className="h-4 w-4" />
                        </a>
                      ) : null}
                      <PrimaryButton
                        busy={busy}
                        disabled={code.length !== 6}
                        onClick={() => void verifyCode()}
                      >
                        Нэвтрэх
                      </PrimaryButton>
                      <ResendRow cooldown={cooldown} busy={busy} onResend={() => void resendOtp()} />
                    </div>
                  ) : null}

                  {view === "pin" ? (
                    <div>
                      <CodeBoxes
                        ariaLabel="PIN код"
                        value={pin}
                        onChange={(v) => {
                          setPin(v);
                          if (error) resetMessages();
                        }}
                        onComplete={(v) => void submitPin(v)}
                        masked
                        autoComplete="current-password"
                        autoFocus
                        disabled={busy}
                        invalid={Boolean(error)}
                      />
                      <ErrorText error={error} />
                      <PrimaryButton busy={busy} disabled={pin.length !== 6} onClick={() => void submitPin()}>
                        Нэвтрэх
                      </PrimaryButton>
                      <div className="mt-5 text-center">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setBusy(true);
                            void startPinSms("reset").finally(() => setBusy(false));
                          }}
                          className="text-sm font-medium text-[#183E95] hover:underline disabled:opacity-60"
                        >
                          PIN мартсан уу? SMS-ээр сэргээх
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {view === "pin-sms" ? (
                    <div className="space-y-6">
                      <div>
                        <p className="mb-2 text-sm font-medium text-slate-700">SMS код</p>
                        <CodeBoxes
                          ariaLabel="SMS код"
                          value={code}
                          onChange={(v) => {
                            setCode(v);
                            if (error) resetMessages();
                          }}
                          onComplete={() => document.getElementById("new-pin")?.focus()}
                          autoFocus
                          disabled={busy}
                        />
                        <DebugCode code={debugCode} />
                      </div>
                      <div>
                        <p className="mb-2 text-sm font-medium text-slate-700">Шинэ PIN (6 орон)</p>
                        <CodeBoxes
                          id="new-pin"
                          ariaLabel="Шинэ PIN"
                          value={pin}
                          onChange={(v) => {
                            setPin(v);
                            if (error) resetMessages();
                          }}
                          onComplete={(v) => void submitPinSms(v)}
                          autoComplete="new-password"
                          disabled={busy}
                          invalid={Boolean(error)}
                        />
                        <p className="mt-2 text-xs text-slate-400">
                          Дараагийн удаа зөвхөн энэ PIN-ээр нэвтэрнэ, SMS хэрэггүй.
                        </p>
                      </div>
                      <div>
                        <ErrorText error={error} />
                        <PrimaryButton
                          busy={busy}
                          disabled={code.length !== 6 || pin.length !== 6}
                          onClick={() => void submitPinSms()}
                        >
                          {pinSmsMode === "setup" ? "PIN хадгалаад нэвтрэх" : "PIN шинэчлээд нэвтрэх"}
                        </PrimaryButton>
                        <ResendRow cooldown={cooldown} busy={busy} onResend={() => void resendPinSms()} />
                      </div>
                    </div>
                  ) : null}

                  {view === "name" ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void submitName();
                      }}
                    >
                      <label htmlFor="name" className="mb-2 block text-sm font-medium text-slate-700">
                        Нэр
                      </label>
                      <div
                        className={`flex h-14 items-center rounded-xl border bg-white px-4 transition focus-within:border-[#183E95] focus-within:ring-2 focus-within:ring-[#183E95]/20 ${
                          error ? "border-rose-300" : "border-slate-200"
                        }`}
                      >
                        <UserIcon className="h-5 w-5 shrink-0 text-slate-400" />
                        <input
                          id="name"
                          autoFocus
                          autoComplete="given-name"
                          placeholder="Жишээ нь: Бат"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (error) resetMessages();
                          }}
                          className="ml-3 h-full min-w-0 flex-1 bg-transparent text-lg text-slate-900 outline-none placeholder:text-slate-300"
                        />
                      </div>
                      <ErrorText error={error} />
                      <PrimaryButton busy={busy} disabled={!name.trim()}>
                        Дуусгах
                      </PrimaryButton>
                      <div className="mt-6 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                        Компанийн урилгын код байгаа юу?{" "}
                        <Link
                          href="/profile/setup?type=agent"
                          className="font-semibold text-[#183E95] hover:underline"
                        >
                          Агентаар бүртгүүлэх
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          backToPhone();
                        }}
                        className="mt-4 text-xs font-medium text-slate-400 hover:text-slate-600"
                      >
                        Өөр дугаараар нэвтрэх
                      </button>
                    </form>
                  ) : null}
                </div>
              </motion.div>
            </AnimatePresence>

          </div>
        </div>

        {/* Other ways in: kept out of the main path, but one tap away */}
        <div className="border-t border-slate-100 px-5 py-5 sm:px-10 lg:px-16">
          <div className="mx-auto flex w-full max-w-[400px] flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
            <a
              href={getCompanyPortalUrl("/login")}
              className="inline-flex items-center gap-2 font-medium text-slate-600 transition hover:text-[#183E95]"
            >
              <Building2 className="h-4 w-4" />
              Компаниар нэвтрэх
            </a>
            <Link
              href="/properties"
              className="hidden font-medium text-slate-400 transition hover:text-[#183E95] lg:inline"
            >
              Нэвтрэхгүйгээр зар хайх →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ---------- small pieces ---------- */

function PrimaryButton({
  children,
  busy,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  busy: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type={onClick ? "button" : "submit"}
      onClick={onClick}
      disabled={busy || disabled}
      className="mt-5 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#183E95] py-3.5 text-base font-semibold text-white shadow-lg shadow-[#183E95]/20 transition hover:bg-[#14347d] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
    >
      {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : children}
      {!busy ? <ArrowRight className="h-4 w-4" /> : null}
    </button>
  );
}

function ErrorText({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-2.5 text-sm font-medium text-rose-600">
      {error}
    </p>
  );
}

function DebugCode({ code }: { code: string | null }) {
  if (!code) return null;
  return (
    <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-center text-xs text-amber-800">
      Туршилтын код: <span className="font-mono font-bold">{code}</span>
    </p>
  );
}

function ResendRow({
  cooldown,
  busy,
  onResend,
}: {
  cooldown: number;
  busy: boolean;
  onResend: () => void;
}) {
  return (
    <p className="mt-5 text-center text-sm text-slate-500">
      Код ирээгүй юу?{" "}
      {cooldown > 0 ? (
        <span className="font-medium text-slate-400">{cooldown} секундын дараа дахин авах</span>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={onResend}
          className="font-semibold text-[#183E95] hover:underline disabled:opacity-60"
        >
          Дахин илгээх
        </button>
      )}
    </p>
  );
}

function BrandPanel() {
  return (
    <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0a2558] via-[#183E95] to-[#1d4ed8] px-12 py-12 lg:flex xl:px-16">
      <div className="pointer-events-none absolute inset-0 opacity-20">
        <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="login-grid" width="56" height="56" patternUnits="userSpaceOnUse">
              <path d="M 56 0 L 0 0 0 56" fill="none" stroke="white" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#login-grid)" />
        </svg>
      </div>
      <div className="pointer-events-none absolute -right-24 top-1/4 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 left-1/4 h-72 w-72 rounded-full bg-amber-400/25 blur-3xl" />

      <Link href="/" className="relative z-10 inline-flex items-center gap-2.5">
        <EasyProLogoMark className="h-11 w-11" />
        <span className="text-2xl font-bold tracking-tight text-white">EasyPro</span>
      </Link>

      <div className="relative z-10 max-w-md">
        <h2 className="text-4xl font-bold leading-[1.15] tracking-tight text-white xl:text-5xl">
          Нэг утасны дугаар.
          <br />
          <span className="text-amber-300">Бүх үйлчилгээ.</span>
        </h2>
        <p className="mt-5 text-base leading-relaxed text-white/75">
          Нууц үг санах хэрэггүй. Утсандаа ирсэн кодоор хэдхэн секундэд нэвтэрч, зараа нийтэлнэ.
        </p>
        <ul className="mt-8 space-y-3.5">
          {[
            { icon: Home, text: "Байр, байшин, газраа хэдхэн алхмаар зарлах" },
            { icon: Search, text: "Өөрийн заруудаа нэг дороос удирдах" },
            { icon: BadgeCheck, text: "Агент, компанитай шууд холбогдох" },
          ].map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-sm text-white/90">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                <Icon className="h-4.5 w-4.5 text-white" />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </div>

      <p className="relative z-10 inline-flex items-center gap-2 text-xs text-white/60">
        <ShieldCheck className="h-4 w-4" />
        Таны дугаар зөвхөн нэвтрэхэд ашиглагдана
      </p>
    </section>
  );
}
