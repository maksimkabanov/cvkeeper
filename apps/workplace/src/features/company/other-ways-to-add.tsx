import type { ReactNode } from "react";
import { Badge, Button, Menu, Text } from "@mantine/core";
import { ChevronDown, Files, FileSpreadsheet } from "lucide-react";
import { Link } from "react-router";
import { useProfileT } from "../profile-data/i18n";
import { IMPORT_ROUTE } from "./import/route";
import { UPLOADS_ROUTE } from "./uploads/route";
import { useWaitingUploads } from "./uploads/use-waiting-uploads";

/** The ways to add many employees at once, with the number of uploaded files that wait for a decision. */
function useWays() {
  const { tr } = useProfileT();
  const waiting = useWaitingUploads();
  return {
    waiting: waiting > 0 && (
      <Badge component="span" size="sm" tt="none" aria-label={tr("company.uploads.waiting", { count: waiting })}>
        {waiting}
      </Badge>
    ),
    uploads: { to: UPLOADS_ROUTE, title: tr("company.uploads.title"), text: tr("company.uploads.menuText"), Icon: Files },
    csv: { to: IMPORT_ROUTE, title: tr("company.import.open"), text: tr("company.import.menuText"), Icon: FileSpreadsheet },
  };
}

type Way = ReturnType<typeof useWays>["csv"];

/** Beside "Add employee", over a list. */
export function OtherWaysMenu() {
  const { tr } = useProfileT();
  const { waiting, uploads, csv } = useWays();
  const item = ({ to, title, text, Icon }: Way, right?: ReactNode) => (
    <Menu.Item component={Link} to={to} leftSection={<Icon size={18} />} rightSection={right}>
      <Text size="sm" fw={500}>
        {title}
      </Text>
      <Text size="xs" c="dimmed">
        {text}
      </Text>
    </Menu.Item>
  );
  return (
    <Menu position="bottom-end" withinPortal shadow="md">
      <Menu.Target>
        <Button variant="default" px="xs" title={tr("company.employees.addMore")} className="shrink-0">
          <span className="sr-only">{tr("company.employees.addMore")} </span>
          {waiting}
          <ChevronDown size={18} />
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        {item(uploads, waiting)}
        {item(csv)}
      </Menu.Dropdown>
    </Menu>
  );
}

/** The same ways in sight, while there are no employees yet. */
export function OtherWaysButtons() {
  const { waiting, uploads, csv } = useWays();
  const button = ({ to, title, Icon }: Way, right?: ReactNode) => (
    <Button
      component={Link}
      to={to}
      variant="default"
      leftSection={<Icon size={16} />}
      rightSection={right}
      className="max-md:w-full"
    >
      {title}
    </Button>
  );
  return (
    <>
      {button(csv)}
      {button(uploads, waiting)}
    </>
  );
}
