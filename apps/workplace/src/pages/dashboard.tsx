import { Link } from "react-router-dom";
import { useTranslation } from "@repo/i18n";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/ui/card";

export function DashboardPage() {
  const { t } = useTranslation();

  const cards = [
    {
      id: "profiles",
      to: "/profiles",
      title: t("workspace.cards.profiles.title", "CV Profiles"),
      description: t(
        "workspace.cards.profiles.description",
        "Управляйте вашими профилями резюме",
      ),
    },
    {
      id: "templates",
      to: "/templates",
      title: t("workspace.cards.templates.title", "Design Templates"),
      description: t(
        "workspace.cards.templates.description",
        "Выберите подходящий шаблон оформления",
      ),
    },
    {
      id: "resumes",
      to: "/resumes",
      title: t("workspace.cards.resumes.title", "Active Resumes"),
      description: t(
        "workspace.cards.resumes.description",
        "Созданные и готовые к экспорту резюме",
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {t("workspace.dashboard.title", "Дашборд")}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {t(
            "workspace.dashboard.description",
            "Добро пожаловать в рабочую область",
          )}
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
          href="/"
          className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
        >
          ← {t("nav.home", "На главную")}
        </a>
      </p>
    </div>
  );
}
