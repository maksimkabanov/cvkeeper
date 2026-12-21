import { Link, useLocation } from "react-router-dom";
import { Anchor, Group } from "@mantine/core";
import { useProfileT } from "../profile-data/i18n";

const PAGES = [
  { to: "/admin/users", title: "admin.users.title" },
  { to: "/admin/plan-requests", title: "admin.planRequests.title" },
  { to: "/admin/feedback", title: "admin.feedback.title" },
];

/** Links to the other admin pages, as no menu leads to them. */
export function AdminLinks() {
  const { tr } = useProfileT();
  const { pathname } = useLocation();

  return (
    <Group gap="md">
      {PAGES.filter(({ to }) => to !== pathname).map(({ to, title }) => (
        <Anchor key={to} component={Link} to={to} size="sm">
          {tr(title)}
        </Anchor>
      ))}
    </Group>
  );
}
