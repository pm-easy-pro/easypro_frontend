"use client";

import { Search, X } from "lucide-react";
import { useState } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Enter дарахад (эсвэл цэвэрлэхэд) onSearch дуудна. */
export function SearchInput({
  value,
  onSearch,
  placeholder = "Хайх...",
  className,
}: {
  value?: string;
  onSearch: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const [draft, setDraft] = useState(value ?? "");
  return (
    <div className={cn("relative w-full max-w-xs", className)}>
      <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={draft}
        placeholder={placeholder}
        className="h-7 pl-7 pr-7 text-[13px]"
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSearch(draft.trim());
        }}
        onBlur={() => {
          if ((value ?? "") !== draft.trim()) onSearch(draft.trim());
        }}
      />
      {draft ? (
        <button
          type="button"
          aria-label="Цэвэрлэх"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-muted"
          onClick={() => {
            setDraft("");
            onSearch("");
          }}
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}
