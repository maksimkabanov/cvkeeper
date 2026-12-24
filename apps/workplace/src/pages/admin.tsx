import { Link } from "react-router-dom";
import { Card, Group, Stack, Text, Title } from "@mantine/core";
import { ChevronRight } from "lucide-react";
import { ADMIN_SECTIONS } from "../features/admin/admin-sections";
import { usePageTitle } from "../features/page-title/use-page-title";
import { useAdminT } from "../features/admin/i18n";

/** The list of the admin pages, for an admin only. */
export default function AdminPage() {
  const { tr } = useAdminT();
  usePageTitle(tr("admin.menu"));

  return (
    <Stack gap="lg" maw={600}>
      <Title order={1} size="h2">{tr("admin.menu")}</Title>
      <Stack gap="sm">
        {ADMIN_SECTIONS.map(({ path, title, icon: Icon }) => (
          <Card
            key={path}
            component={Link}
            to={`/admin/${path}`}
            withBorder
            radius="lg"
            padding="md"
            className="transition-colors hover:bg-muted"
          >
            <Group wrap="nowrap" gap="md">
              <Icon className="size-5 shrink-0" />
              <Text fw={500} className="min-w-0 flex-1">
                {tr(title)}
              </Text>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Group>
          </Card>
        ))}
      </Stack>
    </Stack>
  );
}
