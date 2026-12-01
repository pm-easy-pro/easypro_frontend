"use client";

import { useState } from "react";
import { Button, Input } from "antd";
import { Plus, Trash2 } from "lucide-react";

function digitsOnly(value: string) {
  return value.replace(/\D/g, "").slice(0, 8);
}

export function listingPhoneChoices(
  user: {
    phone?: string;
    agent_profile?: { phone?: string; contact_phones?: string[] } | null;
  },
  extras: Array<string | null | undefined> = [],
) {
  const raw = [
    user.phone,
    user.agent_profile?.phone,
    ...(user.agent_profile?.contact_phones || []),
    ...extras,
  ];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const digits = digitsOnly(item || "");
    if (digits.length !== 8 || seen.has(digits)) continue;
    seen.add(digits);
    out.push(digits);
  }
  return out;
}

/** Ant Design Form-compatible phone picker (button chips). */
export function PhoneChoiceSwitch({
  value,
  onChange,
  options,
}: {
  value?: string;
  onChange?: (next: string) => void;
  options: string[];
}) {
  const current = digitsOnly(String(value || ""));
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((p) => {
        const active = current === p;
        return (
          <button
            key={p}
            type="button"
            onClick={() => onChange?.(p)}
            className={`rounded-xl border px-3.5 py-2.5 font-mono text-sm font-semibold transition ${
              active
                ? "border-[#183E95] bg-[#183E95] text-white shadow-sm"
                : "border-slate-200 bg-white text-slate-700 hover:border-[#183E95]/40"
            }`}
          >
            {p}
          </button>
        );
      })}
    </div>
  );
}

interface ContactPhonesEditorProps {
  loginPhone: string;
  extras: string[];
  onChange: (extras: string[]) => void;
}

export function ContactPhonesEditor({
  loginPhone,
  extras,
  onChange,
}: ContactPhonesEditorProps) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const login = digitsOnly(loginPhone);

  const add = () => {
    const next = digitsOnly(draft);
    if (next.length !== 8) {
      setError("8 оронтой дугаар оруулна уу");
      return;
    }
    if (next === login || extras.includes(next)) {
      setError("Энэ дугаар аль хэдийн байна");
      return;
    }
    if (extras.length >= 8) {
      setError("Хамгийн ихдээ 8 нэмэлт дугаар");
      return;
    }
    onChange([...extras, next]);
    setDraft("");
    setError(null);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
        <div>
          <p className="text-sm font-semibold text-slate-800">{login || "—"}</p>
          <p className="text-xs text-slate-400">Нэвтрэх дугаар · устгахгүй</p>
        </div>
      </div>
      {extras.map((phone) => (
        <div
          key={phone}
          className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5"
        >
          <p className="font-mono text-sm font-semibold text-slate-800">{phone}</p>
          <button
            type="button"
            onClick={() => onChange(extras.filter((p) => p !== phone))}
            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
            aria-label="Дугаар устгах"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      <div className="flex gap-2">
        <Input
          size="large"
          inputMode="numeric"
          maxLength={8}
          value={draft}
          placeholder="Нэмэлт дугаар"
          className="!rounded-xl !font-mono"
          onChange={(e) => {
            setDraft(digitsOnly(e.target.value));
            setError(null);
          }}
          onPressEnter={(e) => {
            e.preventDefault();
            add();
          }}
        />
        <Button
          size="large"
          icon={<Plus className="h-4 w-4" />}
          onClick={add}
          className="!rounded-xl"
        >
          Нэмэх
        </Button>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <p className="text-xs text-slate-400">
        Зар нийтлэхдээ эдгээр дугаараас алийг нь харуулахаа сонгоно.
      </p>
    </div>
  );
}
