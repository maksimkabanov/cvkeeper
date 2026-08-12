import { useMemo, useState } from "react";
import { useTranslation } from "@repo/i18n";
import { Button } from "@repo/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/components/ui/dropdown-menu";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/ui/card";
import { LayoutTemplate, MoreHorizontal, Plus, Trash2 } from "lucide-react";

const initialTemplates = [
  {
    id: "template-1",
    name: "Minimal Executive",
    subtitle: "Layout · typography · modern sections",
    accent: "from-amber-500 to-orange-500",
  },
  {
    id: "template-2",
    name: "Developer Portfolio",
    subtitle: "Layout · dense technical summary · bold headings",
    accent: "from-emerald-500 to-lime-500",
  },
];

export function TemplatesPage() {
  const { t } = useTranslation();
  const [templates, setTemplates] = useState(initialTemplates);

  const empty = useMemo(() => templates.length === 0, [templates.length]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("workspace.templates.title", "Шаблоны оформления")}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {t(
              "workspace.templates.description",
              "Выбирайте и кастомизируйте визуальные шаблоны",
            )}
          </p>
        </div>
        <Button size="sm" className="gap-2">
          <Plus className="size-4" />
          {t("workspace.templates.new", "Новый шаблон")}
        </Button>
      </div>

      {empty ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium text-muted-foreground">
              {t("workspace.templates.empty", "Нет доступных шаблонов")}
            </CardTitle>
            <CardDescription>
              Layout · typography · sections · one-off or reusable
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {templates.map((template) => (
            <Card
              key={template.id}
              className="group overflow-hidden border-border/60"
            >
              <div className={`h-2 bg-gradient-to-r ${template.accent}`} />
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <button className="flex flex-1 items-start gap-3 text-left cursor-pointer">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <LayoutTemplate className="size-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{template.name}</CardTitle>
                    <CardDescription className="mt-1">
                      {template.subtitle}
                    </CardDescription>
                  </div>
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label={`Open actions for ${template.name}`}
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() =>
                        setTemplates((current) =>
                          current.filter((item) => item.id !== template.id),
                        )
                      }
                      className="text-destructive cursor-pointer"
                    >
                      <Trash2 className="size-4 mr-2" />
                      {t("common.delete", "Удалить")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
