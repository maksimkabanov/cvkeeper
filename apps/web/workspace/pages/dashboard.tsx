"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getWorkspacePath } from "@/lib/utils";

export function DashboardPage() {
  const t = useTranslations("workspace.dashboard");
  const tNav = useTranslations("nav");
  const locale = useLocale();
  const baseWorkspacePath = getWorkspacePath(locale, "");
  const cardsData = t.raw("cards");

  const cards = [
    {
      id: "profiles",
      href: `${baseWorkspacePath}/profiles`,
      title: cardsData[0]?.title || "CV Profiles",
      description: cardsData[0]?.description || "",
    },
    {
      id: "templates",
      href: `${baseWorkspacePath}/templates`,
      title: cardsData[1]?.title || "Design Templates",
      description: cardsData[1]?.description || "",
    },
    {
      id: "resumes",
      href: `${baseWorkspacePath}/resumes`,
      title: cardsData[2]?.title || "Active Resumes",
      description: cardsData[2]?.description || "",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("description")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.id}
            href={card.href}
            className="block transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
          >
            <Card className="h-full">
              <CardHeader>
                <CardTitle className="text-lg">{card.title}</CardTitle>
                <CardDescription>{card.description}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>

      <p className="text-sm text-muted-foreground">
        <Link
          href="/"
          className="underline-offset-4 hover:underline inline-flex items-center gap-1"
        >
          ← {tNav("home")}
        </Link>
      </p>
    </div>
  );
}
