"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { LanguageSelector } from "@/components/language-selector";
import { cn, getWorkspacePath } from "@/lib/utils";
import {
  FileText,
  LayoutDashboard,
  User,
  LayoutTemplate,
  FileOutput,
} from "lucide-react";
import { defaultLocale } from "@/i18n/config";

type WorkspaceShellProps = {
  currentPath: string;
  children: React.ReactNode;
};

const navIcons = {
  dashboard: LayoutDashboard,
  profiles: User,
  templates: LayoutTemplate,
  resumes: FileOutput,
} as const;

export function WorkspaceShell({ currentPath, children }: WorkspaceShellProps) {
  const locale = useLocale();
  const tWorkspace = useTranslations("workspace");
  const tNav = useTranslations("nav");
  const tMeta = useTranslations("meta");

  const baseWorkspacePath = getWorkspacePath(locale, "");

  const navItems = [
    {
      route: "/",
      label: tWorkspace("nav.dashboard"),
      icon: navIcons.dashboard,
    },
    {
      route: "/profiles",
      label: tWorkspace("nav.profiles"),
      icon: navIcons.profiles,
    },
    {
      route: "/templates",
      label: tWorkspace("nav.templates"),
      icon: navIcons.templates,
    },
    {
      route: "/resumes",
      label: tWorkspace("nav.resumes"),
      icon: navIcons.resumes,
    },
  ];

  const getFullRoute = (route: string) => {
    if (route === "/") return baseWorkspacePath;
    return `${baseWorkspacePath}${route}`;
  };

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-border/60 bg-muted/20 md:w-56 md:border-b-0 md:border-r">
        <div className="flex h-14 items-center gap-2 border-b border-border/40 px-4 md:h-16">
          <Link
            href={locale === defaultLocale ? "/" : `/${locale}`}
            className="flex items-center gap-2 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            <FileText className="size-5 text-primary" />
            <span className="font-bold tracking-tight text-foreground">
              {tMeta("siteName")}
            </span>
          </Link>
        </div>

        <nav className="flex gap-1 overflow-x-auto p-2 md:flex-col">
          {navItems.map((item) => {
            const isActive = currentPath === item.route;

            return (
              <Link
                key={item.route}
                href={getFullRoute(item.route)}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden p-4 md:block">
          <LanguageSelector label={tNav("language")} />
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center justify-end border-b border-border/40 px-4 md:hidden">
          <LanguageSelector label={tNav("language")} />
        </header>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
