"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { LanguageLinks } from "./language-links";

type Props = { current: Locale; label: string };

/** The languages behind a small button in the header. Narrow screens have them in `MobileMenu`. */
export function LanguageMenu({ current, label }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={root} className="relative hidden lg:block">
      <button
        ref={button}
        type="button"
        aria-label={`${label}: ${current.toUpperCase()}`}
        aria-expanded={open}
        aria-controls="language-menu"
        onClick={() => setOpen(!open)}
        className="flex h-9 items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground uppercase outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {current}
        <ChevronDown className="size-3.5" />
      </button>
      <nav
        id="language-menu"
        aria-label={label}
        hidden={!open}
        className="absolute top-full right-0 mt-2 min-w-36 rounded-xl border border-border bg-background p-1.5 shadow-lg"
      >
        <LanguageLinks
          current={current}
          onChoose={() => setOpen(false)}
          linkClassName="block rounded-lg px-3 py-2 text-sm outline-none transition-colors hover:bg-mist focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=true]:font-medium aria-[current=true]:text-primary"
        />
      </nav>
    </div>
  );
}
