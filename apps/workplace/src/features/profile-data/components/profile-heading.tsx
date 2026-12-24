import { Badge, Group, Text } from "@mantine/core";
import { useCompany } from "../../company/use-company";
import { profileHeading } from "../model/names";
import type { ProfileDataSummary } from "../model/types";

/** The parts of a profile that name it in a list. */
export type NamedProfile = Pick<ProfileDataSummary, "id" | "title" | "project" | "name" | "label" | "employee">;

/**
 * A profile as every list names it: what leads, the project beside it and the
 * other parts below. An empty part is not shown.
 */
export function ProfileHeading({ profile, size }: { profile: NamedProfile; size: "sm" | "lg" }) {
  const { manages } = useCompany();
  const heading = profileHeading(profile, manages ? "COMPANY" : "PERSONAL");
  return (
    <div className="min-w-0">
      {/* The project goes to a line of its own rather than cut the title */}
      <Group gap="xs" className="gap-y-0.5">
        <Text fw={600} size={size} truncate maw="100%">
          {heading.main}
        </Text>
        {profile.project && (
          <Badge variant="outline" color="gray" radius="sm" tt="none" maw="100%">
            {profile.project}
          </Badge>
        )}
      </Group>
      {heading.details.length > 0 && (
        <Text size={size === "lg" ? "sm" : "xs"} c="dimmed" truncate>
          {heading.details.join(" · ")}
        </Text>
      )}
    </div>
  );
}
