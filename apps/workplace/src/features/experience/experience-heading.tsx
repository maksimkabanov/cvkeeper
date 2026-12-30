import { Text, Title } from "@mantine/core";
import { cn } from "@repo/ui/lib/utils";
import { Link } from "react-router";
import { useProfileT } from "../profile-data/i18n";

const TABS = { experience: "/experience", skills: "/experience/skills" } as const;

/** One heading for what a person has done and what they know, with the way between the two pages. */
export function ExperienceHeading({ tab }: { tab: keyof typeof TABS }) {
  const { tr } = useProfileT();
  return (
    <div>
      <Title order={1} size="h2">
        {tr("experience.title")}
      </Title>
      <nav aria-label={tr("experience.title")} className="mt-3 flex gap-1 border-b">
        {(["experience", "skills"] as const).map((one) => (
          <Link
            key={one}
            to={TABS[one]}
            aria-current={one === tab ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm pointer-coarse:py-2.5",
              one === tab
                ? "border-primary font-medium text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tr(`experience.tabs.${one}`)}
          </Link>
        ))}
      </nav>
      <Text c="dimmed" mt="md">
        {tr(tab === "skills" ? "skills.description" : "experience.description")}
      </Text>
    </div>
  );
}
