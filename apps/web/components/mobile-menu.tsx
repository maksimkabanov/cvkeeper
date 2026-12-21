"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

type NavLink = { href: string; label: string };

type MobileMenuProps = {
  label: string;
  links: NavLink[];
  signIn: NavLink;
  /** The language selector. */
  children: React.ReactNode;
};

export function MobileMenu({
  label,
  links,
  signIn,
  children,
}: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const itemClass = "block py-3 text-lg font-medium";

  return (
    <div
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
          <a href={signIn.href} className={itemClass}>
            {signIn.label}
          </a>
        </nav>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
