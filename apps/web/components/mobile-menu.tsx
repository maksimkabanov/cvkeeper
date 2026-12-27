"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { LanguageLinks } from "./language-links";

type NavLink = { href: string; label: string };

type MobileMenuProps = {
  label: string;
  links: NavLink[];
  locale: Locale;
  languageLabel: string;
};

export function MobileMenu({
  label,
  links,
  locale,
  languageLabel,
}: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const itemClass = "block py-3 text-lg font-medium";

  return (
    <div
      // Only catches Escape from the button and the links inside
      role="presentation"
      className="lg:hidden"
      onKeyDown={(event) => event.key === "Escape" && close()}
    >
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(!open)}
        className="-mr-2 flex size-10 items-center justify-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>
      <div
        id="mobile-menu"
        hidden={!open}
        className="absolute inset-x-0 top-full border-b border-border bg-background px-4 pt-2 pb-6 shadow-lg"
      >
        <nav className="divide-y divide-border">
          {links.map(({ href, label: text }) => (
            <Link key={href} href={href} onClick={close} className={itemClass}>
              {text}
            </Link>
          ))}
        </nav>
        <nav aria-label={languageLabel} className="border-t border-border pt-3">
          <LanguageLinks
            current={locale}
            onChoose={close}
            className="-mx-2 flex flex-wrap gap-2"
            linkClassName="block rounded-lg px-2 py-2 text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-[current=true]:font-medium aria-[current=true]:text-primary"
          />
        </nav>
      </div>
    </div>
  );
}
