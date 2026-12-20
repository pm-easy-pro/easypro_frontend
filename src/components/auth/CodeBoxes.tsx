"use client";

import { useRef, useState } from "react";

type CodeBoxesProps = {
  value: string;
  onChange: (value: string) => void;
  /** Called once all digits are entered */
  onComplete?: (value: string) => void;
  length?: number;
  masked?: boolean;
  autoFocus?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  /** "one-time-code" lets iOS / Android fill the SMS code automatically */
  autoComplete?: string;
  ariaLabel: string;
  id?: string;
};

/**
 * One real <input> stretched over N visual boxes. A single input (instead of
 * N inputs) keeps SMS autofill, paste and backspace working on every phone.
 */
export function CodeBoxes({
  value,
  onChange,
  onComplete,
  length = 6,
  masked = false,
  autoFocus = false,
  disabled = false,
  invalid = false,
  autoComplete = "one-time-code",
  ariaLabel,
  id,
}: CodeBoxesProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const activeIndex = Math.min(value.length, length - 1);

  return (
    <div className="relative" onClick={() => inputRef.current?.focus()}>
      <div className="flex justify-between gap-2" aria-hidden>
        {Array.from({ length }).map((_, i) => {
          const char = value[i];
          const isActive = focused && i === activeIndex;
          return (
            <div
              key={i}
              className={`flex h-14 flex-1 items-center justify-center rounded-xl border bg-white font-mono text-2xl font-bold text-slate-900 transition sm:h-16 ${
                invalid
                  ? "border-rose-300 bg-rose-50/40"
                  : isActive
                    ? "border-[#183E95] ring-2 ring-[#183E95]/20"
                    : char
                      ? "border-slate-300"
                      : "border-slate-200"
              }`}
            >
              {char ? (masked ? "•" : char) : isActive ? (
                <span className="h-6 w-px animate-pulse bg-[#183E95]" />
              ) : null}
            </div>
          );
        })}
      </div>
      <input
        ref={inputRef}
        id={id}
        aria-label={ariaLabel}
        type={masked ? "password" : "text"}
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        disabled={disabled}
        maxLength={length}
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => {
          const next = e.target.value.replace(/\D/g, "").slice(0, length);
          onChange(next);
          if (next.length === length) onComplete?.(next);
        }}
        className="absolute inset-0 h-full w-full cursor-text text-base opacity-0"
      />
    </div>
  );
}
