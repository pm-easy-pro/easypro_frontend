"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Button, Form, Input, message } from "antd";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Home,
  KeyRound,
  Phone,
  Search,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";

import { EasyProLogoMark } from "@/components/layout/EasyProLogoMark";
import { SiteIntroText } from "@/components/layout/SiteIntroText";
import {
  agentPinResetSendOtp,
  agentPinSetupSendOtp,
  agentPinStatus,
  sendOtp,
} from "@/lib/api";
import { getPostAuthPath, getProfileSetupPath } from "@/lib/auth-routes";
import { getCompanyPortalUrl } from "@/lib/portals";
import { useAuth } from "@/providers/AuthProvider";

type Audience = "user" | "agent";
type AgentMode = "login" | "setup" | "reset";

function HeroBackdrop() {
  return (
    <>
      <div className="pointer-events-none absolute inset-0 opacity-25">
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
    </>
  );
}

function digitsOnly(value: string, max = 8) {
  return value.replace(/\D/g, "").slice(0, max);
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
    user,
    loading,
  } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const invite = searchParams.get("invite");
  const modeParam = searchParams.get("mode");
  const nextPath =
    searchParams.get("next") ||
    (invite ? getProfileSetupPath(invite) : "/");

  const [audience, setAudience] = useState<Audience>(
    modeParam === "agent" ? "agent" : "user",
  );
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [agentMode, setAgentMode] = useState<AgentMode>("login");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [debugCode, setDebugCode] = useState<string | null>(null);
  const [form] = Form.useForm();
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (modeParam === "agent") setAudience("agent");
  }, [modeParam]);

  useEffect(() => {
    if (!cooldown) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  useEffect(() => {
    if (!loading && user) {
      if (user.profile_completed === false) {
        router.replace(getProfileSetupPath(invite));
      } else {
        const dest = getPostAuthPath(user, { invite });
        if (dest.startsWith("http")) {
          window.location.replace(dest);
        } else {
          router.replace(dest);
        }
      }
    }
  }, [loading, user, router, nextPath, invite]);

  const switchAudience = (next: Audience) => {
    setAudience(next);
    setStep("phone");
    setAgentMode("login");
    setCode("");
    setDebugCode(null);
    setDisplayName("");
    form.resetFields(["code", "pin", "pin_confirm"]);
  };

  const handleSend = async (phoneValue?: string) => {
    const p = digitsOnly(phoneValue ?? phone);
    if (p.length !== 8) {
      message.error("Утасны дугаар 8 оронтой байх ёстой");
      return;
    }
    setSending(true);
    try {
      const res = await sendOtp(p);
      setPhone(p);
      setStep("otp");
      setCode("");
      setCooldown(60);
      setDebugCode(res.debug_code || null);
      message.success(res.sms_sent ? "SMS код илгээлээ" : "Код үүсгэлээ (debug)");
      if (res.debug_code) {
        message.info(`Debug код: ${res.debug_code}`, 8);
      }
    } catch (err: unknown) {
      const data =
        err && typeof err === "object" && "response" in err
          ? (err as {
              response?: { data?: { detail?: string; phone?: string; retry_after?: number } };
            }).response?.data
          : undefined;
      if (data?.retry_after) setCooldown(data.retry_after);
      message.error(data?.detail || data?.phone || "SMS илгээхэд алдаа гарлаа");
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async (otpCode?: string) => {
    const c = (otpCode ?? code).replace(/\D/g, "");
    if (c.length !== 6) {
      message.error("6 оронтой код оруулна уу");
      return;
    }
    setVerifying(true);
    try {
      const me = await loginWithOtp(phone, c);
      message.success("Амжилттай нэвтэрлээ");
      if (!me.profile_completed) {
        router.push(getProfileSetupPath(invite));
      } else {
        const dest = getPostAuthPath(me, { invite });
        if (dest.startsWith("http")) {
          window.location.assign(dest);
        } else {
          router.push(dest);
        }
      }
    } catch (err: unknown) {
      const data =
        err && typeof err === "object" && "response" in err
          ? (err as { response?: { data?: { detail?: string; code?: string } } }).response?.data
          : undefined;
      message.error(data?.detail || data?.code || "Код буруу байна");
    } finally {
      setVerifying(false);
    }
  };

  const onOtpDigit = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const chars = code.padEnd(6, " ").split("");
    chars[index] = digit || " ";
    const next = chars.join("").replace(/ /g, "").slice(0, 6);
    setCode(next);
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
    if (next.length === 6) {
      void handleVerify(next);
    }
  };

  const onOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const resolvePhone = (raw?: string) =>
    digitsOnly(raw ?? phone ?? form.getFieldValue("phone") ?? "");

  const startSetup = async (p: string) => {
    const sent = await agentPinSetupSendOtp(p);
    setDebugCode(sent.debug_code || null);
    setCooldown(60);
    form.resetFields(["code", "pin", "pin_confirm"]);
    setAgentMode("setup");
    message.success(sent.message);
  };

  const startReset = async () => {
    const phoneValue = resolvePhone();
    if (phoneValue.length !== 8) {
      message.error("Эхлээд утасны дугаар оруулна уу");
      return;
    }
    setVerifying(true);
    try {
      const status = await agentPinStatus(phoneValue);
      setPhone(status.phone);
      setDisplayName(status.display_name || "");
      form.setFieldsValue({ phone: status.phone });
      if (status.needs_setup) {
        await startSetup(status.phone);
        return;
      }
      const sent = await agentPinResetSendOtp(status.phone);
      setDebugCode(sent.debug_code || null);
      setCooldown(60);
      form.resetFields(["code", "pin", "pin_confirm"]);
      setAgentMode("reset");
      message.success(sent.message);
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "SMS илгээхэд алдаа";
      message.error(detail);
    } finally {
      setVerifying(false);
    }
  };

  const resendAgentOtp = async () => {
    if (cooldown > 0 || !phone) return;
    setSending(true);
    try {
      const sent =
        agentMode === "setup"
          ? await agentPinSetupSendOtp(phone)
          : await agentPinResetSendOtp(phone);
      setDebugCode(sent.debug_code || null);
      setCooldown(60);
      message.success(sent.message);
    } catch (err: unknown) {
      const data = (
        err as { response?: { data?: { detail?: string; retry_after?: number } } }
      )?.response?.data;
      if (data?.retry_after) setCooldown(data.retry_after);
      message.error(data?.detail || "Дахин илгээхэд алдаа");
    } finally {
      setSending(false);
    }
  };

  const onAgentLogin = async (values: { phone: string; pin: string }) => {
    const phoneValue = resolvePhone(values.phone);
    setVerifying(true);
    try {
      const status = await agentPinStatus(phoneValue);
      setPhone(status.phone);
      setDisplayName(status.display_name || "");
      if (status.needs_setup) {
        message.info("PIN тохируулаагүй байна. SMS-ээр тохируулна уу.");
        await startSetup(status.phone);
        return;
      }
      await loginWithAgentPin(status.phone, values.pin);
      message.success("Амжилттай нэвтэрлээ");
      router.push("/portal/agent");
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Нэвтрэх мэдээлэл буруу байна";
      message.error(detail);
    } finally {
      setVerifying(false);
    }
  };

  const onAgentSetupOrReset = async (values: {
    code: string;
    pin: string;
    pin_confirm: string;
  }) => {
    setVerifying(true);
    try {
      if (agentMode === "setup") {
        await setupAgentPin({
          phone,
          code: values.code,
          pin: values.pin,
          pin_confirm: values.pin_confirm,
        });
        message.success("PIN тохируулагдаж, нэвтэрлээ");
      } else {
        await resetAgentPin({
          phone,
          code: values.code,
          pin: values.pin,
          pin_confirm: values.pin_confirm,
        });
        message.success("PIN шинэчлэгдэж, нэвтэрлээ");
      }
      router.push("/portal/agent");
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Алдаа гарлаа";
      message.error(detail);
    } finally {
      setVerifying(false);
    }
  };

  if (!loading && user) {
    return null;
  }

  const title =
    audience === "agent"
      ? agentMode === "setup"
        ? "PIN тохируулах"
        : agentMode === "reset"
          ? "PIN сэргээх"
          : "Агент нэвтрэх"
      : step === "otp"
        ? "Код оруулах"
        : "Нэвтрэх / Бүртгүүлэх";

  const subtitle =
    audience === "agent"
      ? agentMode === "login"
        ? "Утасны дугаар болон 6 оронтой PIN код"
        : `${phone} руу илгээсэн SMS кодоор шинэ PIN тохируулна`
      : step === "phone"
        ? "Утасны дугаараа оруулна уу"
        : `${phone} дугаар руу илгээсэн 6 оронтой код`;

  return (
    <div className="grid min-h-dvh w-full lg:grid-cols-2">
      <section className="relative flex min-h-[36vh] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0a2558] via-[#183E95] to-[#1d4ed8] px-6 py-8 sm:px-10 lg:min-h-dvh lg:px-14 lg:py-12">
        <HeroBackdrop />
        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <EasyProLogoMark className="h-11 w-11 md:h-12 md:w-12" />
            <span className="text-2xl font-bold tracking-tight text-white">EasyPro</span>
          </Link>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 my-8 max-w-xl lg:my-0"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white/95 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Монголын үл хөдлөх хөрөнгийн платформ
          </p>
          <h1 className="mt-6 text-3xl font-bold leading-[1.15] tracking-tight text-white sm:text-4xl lg:text-5xl">
            Зар нийтлэ.
            <br />
            <span className="text-amber-300">Худалдан авагчдаа</span>
            <br />
            хүрээрэй.
          </h1>
          <SiteIntroText
            className="mt-5 max-w-lg space-y-4"
            paragraphClassName="text-base leading-relaxed text-white/80"
          />
        </motion.div>
        <div className="relative z-10 hidden gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-1">
          {[
            {
              icon: Home,
              title: "Зар нийтлэх",
              text: "Зураг, газрын зураг, дэлгэрэнгүй мэдээллээр мэргэжлийн зар гаргана",
            },
            {
              icon: Search,
              title: "Хурдан хайлт",
              text: "Дүүрэг, үнэ, өрөө, байршлын шүүлтүүрээр хэрэгтэй зарыг олно",
            },
            {
              icon: Users,
              title: "Агент & компани",
              text: "Урилгын кодоор багтаа нэгдэж, заруудаа хамт удирдана",
            },
            {
              icon: BadgeCheck,
              title: "Ил тод мэдээлэл",
              text: "Баталгаажсан профайл, ойролцоох байршил, шууд холбоо барих",
            },
          ].map(({ icon: Icon, title: cardTitle, text }, i) => (
            <motion.div
              key={cardTitle}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.06 }}
              className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 backdrop-blur-md"
            >
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <Icon className="h-5 w-5 text-white" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-white">{cardTitle}</span>
                <span className="mt-0.5 block text-xs leading-snug text-white/75">{text}</span>
              </span>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="flex min-h-[64vh] flex-col justify-center bg-white px-6 py-10 sm:px-12 lg:min-h-dvh lg:px-14">
        <div className="mx-auto w-full max-w-[420px]">
          <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => switchAudience("user")}
              className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                audience === "user"
                  ? "bg-white text-[#183E95] shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Хэрэглэгч · OTP
            </button>
            <button
              type="button"
              onClick={() => switchAudience("agent")}
              className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                audience === "agent"
                  ? "bg-white text-[#183E95] shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Агент · PIN
            </button>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">{title}</h2>
            <p className="mt-2 text-slate-500">{subtitle}</p>
            {displayName && audience === "agent" && agentMode === "login" ? (
              <p className="mt-1 text-sm font-medium text-slate-700">{displayName}</p>
            ) : null}
          </div>

          {audience === "user" ? (
            step === "phone" ? (
              <Form
                form={form}
                layout="vertical"
                requiredMark={false}
                onFinish={(v) => handleSend(v.phone)}
                initialValues={{ phone }}
              >
                <Form.Item
                  name="phone"
                  label={<span className="font-medium text-slate-700">Утасны дугаар</span>}
                  rules={[
                    { required: true, message: "Утас оруулна уу" },
                    { pattern: /^\d{8}$/, message: "Яг 8 оронтой тоо оруулна уу" },
                  ]}
                  getValueFromEvent={(e) => digitsOnly(e.target.value)}
                >
                  <Input
                    size="large"
                    prefix={<Phone className="h-4 w-4 text-slate-400" />}
                    placeholder="99112233"
                    inputMode="numeric"
                    maxLength={8}
                    className="!rounded-xl !border-slate-200 !py-2.5 !font-mono !text-lg !tracking-wider"
                    autoComplete="tel"
                    onChange={(e) => setPhone(digitsOnly(e.target.value))}
                  />
                </Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  block
                  size="large"
                  loading={sending}
                  className="!mt-2 !h-12 !rounded-xl !text-base !font-semibold !shadow-lg"
                  icon={<ArrowRight className="h-4 w-4" />}
                  iconPosition="end"
                >
                  Код авах
                </Button>
              </Form>
            ) : (
              <div>
                <div className="mb-6 flex justify-center gap-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <input
                      key={i}
                      ref={(el) => {
                        otpRefs.current[i] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={code[i] || ""}
                      onChange={(e) => onOtpDigit(i, e.target.value)}
                      onKeyDown={(e) => onOtpKeyDown(i, e)}
                      onPaste={(e) => {
                        e.preventDefault();
                        const pasted = e.clipboardData
                          .getData("text")
                          .replace(/\D/g, "")
                          .slice(0, 6);
                        if (!pasted) return;
                        setCode(pasted);
                        if (pasted.length === 6) void handleVerify(pasted);
                      }}
                      className="h-14 w-11 rounded-xl border border-slate-200 bg-white text-center font-mono text-xl font-bold text-slate-900 outline-none transition focus:border-[#183E95] focus:ring-2 focus:ring-[#183E95]/20 sm:w-12"
                      autoFocus={i === 0}
                    />
                  ))}
                </div>

                {debugCode ? (
                  <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-center text-xs text-amber-800">
                    Debug код: <span className="font-mono font-bold">{debugCode}</span>
                  </p>
                ) : null}

                <Button
                  type="primary"
                  block
                  size="large"
                  loading={verifying}
                  onClick={() => handleVerify()}
                  className="!h-12 !rounded-xl !text-base !font-semibold !shadow-lg"
                >
                  Баталгаажуулах
                </Button>

                <div className="mt-5 flex items-center justify-between text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setStep("phone");
                      setCode("");
                      setDebugCode(null);
                    }}
                    className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-[#183E95]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Дугаар солих
                  </button>
                  <button
                    type="button"
                    disabled={cooldown > 0 || sending}
                    onClick={() => handleSend(phone)}
                    className="font-semibold text-[#183E95] disabled:text-slate-300"
                  >
                    {cooldown > 0 ? `Дахин илгээх (${cooldown}с)` : "Дахин илгээх"}
                  </button>
                </div>
              </div>
            )
          ) : agentMode === "login" ? (
            <Form
              form={form}
              layout="vertical"
              requiredMark={false}
              size="large"
              onFinish={onAgentLogin}
              initialValues={{ phone }}
            >
              <Form.Item
                name="phone"
                label={<span className="font-medium text-slate-700">Утасны дугаар</span>}
                rules={[
                  { required: true, message: "Утас оруулна уу" },
                  { pattern: /^\d{8}$/, message: "Яг 8 оронтой тоо" },
                ]}
                getValueFromEvent={(e) => digitsOnly(e.target.value)}
              >
                <Input
                  size="large"
                  prefix={<Phone className="h-4 w-4 text-slate-400" />}
                  placeholder="99112233"
                  inputMode="numeric"
                  maxLength={8}
                  className="!rounded-xl !border-slate-200 !font-mono !tracking-wider"
                  autoComplete="tel"
                  onChange={(e) => setPhone(digitsOnly(e.target.value))}
                />
              </Form.Item>
              <Form.Item
                name="pin"
                label={<span className="font-medium text-slate-700">PIN код</span>}
                rules={[
                  { required: true, message: "PIN оруулна уу" },
                  { pattern: /^\d{6}$/, message: "6 оронтой тоо" },
                ]}
                getValueFromEvent={(e) => digitsOnly(e.target.value, 6)}
              >
                <Input.Password
                  size="large"
                  prefix={<KeyRound className="h-4 w-4 text-slate-400" />}
                  placeholder="••••••"
                  maxLength={6}
                  inputMode="numeric"
                  className="!rounded-xl !border-slate-200 !font-mono !tracking-widest"
                  autoComplete="current-password"
                />
              </Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={verifying}
                className="!mt-1 !h-12 !rounded-xl !text-base !font-semibold !shadow-lg"
                icon={<ArrowRight className="h-4 w-4" />}
                iconPosition="end"
              >
                Нэвтрэх
              </Button>
              <div className="mt-5 text-center">
                <button
                  type="button"
                  disabled={verifying}
                  onClick={() => void startReset()}
                  className="text-sm font-medium text-[#183E95] hover:underline disabled:opacity-60"
                >
                  PIN мартсан уу? SMS-ээр сэргээх
                </button>
              </div>
            </Form>
          ) : (
            <Form
              form={form}
              layout="vertical"
              requiredMark={false}
              size="large"
              onFinish={onAgentSetupOrReset}
            >
              {debugCode ? (
                <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-center text-xs text-amber-800">
                  Debug код: <span className="font-mono font-bold">{debugCode}</span>
                </p>
              ) : null}
              <Form.Item
                name="code"
                label={<span className="font-medium text-slate-700">SMS код</span>}
                rules={[
                  { required: true, message: "Код оруулна уу" },
                  { pattern: /^\d{6}$/, message: "6 оронтой тоо" },
                ]}
                getValueFromEvent={(e) => digitsOnly(e.target.value, 6)}
              >
                <Input
                  size="large"
                  prefix={<Smartphone className="h-4 w-4 text-slate-400" />}
                  placeholder="000000"
                  maxLength={6}
                  inputMode="numeric"
                  className="!rounded-xl !border-slate-200 !font-mono !tracking-widest"
                />
              </Form.Item>
              <Form.Item
                name="pin"
                label={<span className="font-medium text-slate-700">Шинэ PIN</span>}
                rules={[
                  { required: true, message: "PIN оруулна уу" },
                  { pattern: /^\d{6}$/, message: "6 оронтой тоо" },
                ]}
                getValueFromEvent={(e) => digitsOnly(e.target.value, 6)}
              >
                <Input.Password
                  size="large"
                  prefix={<KeyRound className="h-4 w-4 text-slate-400" />}
                  maxLength={6}
                  inputMode="numeric"
                  placeholder="••••••"
                  className="!rounded-xl !border-slate-200 !font-mono !tracking-widest"
                />
              </Form.Item>
              <Form.Item
                name="pin_confirm"
                label={<span className="font-medium text-slate-700">PIN дахин</span>}
                dependencies={["pin"]}
                rules={[
                  { required: true, message: "Дахин оруулна уу" },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue("pin") === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error("PIN таарахгүй байна"));
                    },
                  }),
                ]}
                getValueFromEvent={(e) => digitsOnly(e.target.value, 6)}
              >
                <Input.Password
                  size="large"
                  maxLength={6}
                  inputMode="numeric"
                  placeholder="••••••"
                  className="!rounded-xl !border-slate-200 !font-mono !tracking-widest"
                />
              </Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={verifying}
                className="!h-12 !rounded-xl !text-base !font-semibold !shadow-lg"
              >
                {agentMode === "setup" ? "PIN тохируулах" : "PIN шинэчлэх"}
              </Button>
              <div className="mt-5 flex items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setAgentMode("login");
                    setDebugCode(null);
                    form.resetFields(["code", "pin", "pin_confirm"]);
                  }}
                  className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-[#183E95]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Буцах
                </button>
                <button
                  type="button"
                  disabled={cooldown > 0 || sending}
                  onClick={() => void resendAgentOtp()}
                  className="font-semibold text-[#183E95] disabled:text-slate-300"
                >
                  {cooldown > 0 ? `Дахин (${cooldown}с)` : "Дахин илгээх"}
                </button>
              </div>
            </Form>
          )}

          <p className="mt-8 text-center">
            <Link href="/properties" className="text-sm text-slate-400 hover:text-[#183E95]">
              Нэвтрэхгүйгээр зар хайх →
            </Link>
          </p>

          <a
            href={getCompanyPortalUrl("/login")}
            className="mt-6 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 transition hover:border-[#183E95]/40 hover:bg-[#183E95]/5"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#183E95]/10 text-[#183E95]">
              <Building2 className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-900">Компаниар нэвтрэх</span>
              <span className="block text-xs text-slate-500">Нэвтрэх нэр, нууц үгээр</span>
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </a>
        </div>
      </section>
    </div>
  );
}
