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
import { FileText, MoreHorizontal, Plus, Trash2 } from "lucide-react";

const initialResumes = [
  {
    id: "resume-1",
    name: "Senior Platform Engineer",
    subtitle: "Profile + template → preview → export PDF",
    accent: "from-rose-500 to-pink-500",
  },
  {
    id: "resume-2",
    name: "Lead Product Designer",
    subtitle: "Profile + template → polished PDF export",
    accent: "from-indigo-500 to-blue-500",
  },
];

export function ResumesPage() {
  const { t } = useTranslation();
  const [resumes, setResumes] = useState(initialResumes);

  const empty = useMemo(() => resumes.length === 0, [resumes.length]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("workspace.resumes.title", "Готовые резюме")}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {t(
              "workspace.resumes.description",
              "Экспортированные версии вашего резюме",
            )}
          </p>
        </div>
        <Button size="sm" className="gap-2">
          <Plus className="size-4" />
          {t("workspace.resumes.new", "Создать резюме")}
        </Button>
      </div>

      {empty ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium text-muted-foreground">
              {t("workspace.resumes.empty", "Нет созданных резюме")}
            </CardTitle>
            <CardDescription>
              Profile + template → preview → export PDF
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {resumes.map((resume) => (
            <Card
              key={resume.id}
              className="group overflow-hidden border-border/60"
            >
              <div className={`h-2 bg-gradient-to-r ${resume.accent}`} />
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <button className="flex flex-1 items-start gap-3 text-left cursor-pointer">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <FileText className="size-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{resume.name}</CardTitle>
                    <CardDescription className="mt-1">
                      {resume.subtitle}
                    </CardDescription>
                  </div>
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label={`Open actions for ${resume.name}`}
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() =>
                        setResumes((current) =>
                          current.filter((item) => item.id !== resume.id),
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
