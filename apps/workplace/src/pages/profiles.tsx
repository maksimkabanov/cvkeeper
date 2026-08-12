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
import { FileCode2, MoreHorizontal, Plus, Trash2 } from "lucide-react";

const initialProfiles = [
  {
    id: "profile-1",
    name: "Backend Engineer",
    subtitle: "JSON Resume · backend, systems, distributed apps",
    accent: "from-sky-500 to-cyan-500",
  },
  {
    id: "profile-2",
    name: "Product Designer",
    subtitle: "JSON Resume · design systems, UX, leadership",
    accent: "from-violet-500 to-fuchsia-500",
  },
];

export function ProfilesPage() {
  const { t } = useTranslation();
  const [profiles, setProfiles] = useState(initialProfiles);

  const empty = useMemo(() => profiles.length === 0, [profiles.length]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t("workspace.profiles.title", "Профили резюме")}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {t(
              "workspace.profiles.description",
              "Управляйте вашими профилями для генерации резюме",
            )}
          </p>
        </div>
        <Button size="sm" className="gap-2">
          <Plus className="size-4" />
          {t("workspace.profiles.new", "Новый профиль")}
        </Button>
      </div>

      {empty ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium text-muted-foreground">
              {t("workspace.profiles.empty", "Нет созданных профилей")}
            </CardTitle>
            <CardDescription>
              JSON Resume · basics, work, education, skills
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {profiles.map((profile) => (
            <Card
              key={profile.id}
              className="group overflow-hidden border-border/60"
            >
              <div className={`h-2 bg-gradient-to-r ${profile.accent}`} />
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <button className="flex flex-1 items-start gap-3 text-left cursor-pointer">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <FileCode2 className="size-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{profile.name}</CardTitle>
                    <CardDescription className="mt-1">
                      {profile.subtitle}
                    </CardDescription>
                  </div>
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label={`Open actions for ${profile.name}`}
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() =>
                        setProfiles((current) =>
                          current.filter((item) => item.id !== profile.id),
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
