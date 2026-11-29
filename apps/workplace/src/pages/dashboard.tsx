import { Link } from "react-router-dom";
import { useTranslation } from "@repo/i18n";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/ui/card";

export function DashboardPage() {
  const { t, locale } = useTranslation();

  const cards = [
    {
      id: "profiles",
      to: "/profiles",
      title: t("workplace.dashboard.cards.profiles.title"),
      description: t("workplace.dashboard.cards.profiles.description"),
    },
    {
      id: "templates",
      to: "/templates",
      title: t("workplace.dashboard.cards.templates.title"),
      description: t("workplace.dashboard.cards.templates.description"),
    },
    {
      id: "resumes",
      to: "/resumes",
      title: t("workplace.dashboard.cards.resumes.title"),
      description: t("workplace.dashboard.cards.resumes.description"),
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("workplace.dashboard.title")}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {t("workplace.dashboard.description")}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.id}
            to={card.to}
            className="block rounded-xl transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
        <a
          href={`/${locale}`}
          className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
        >
          ← {t("nav.main")}
        </a>
      </p>
    </div>
  );
}
