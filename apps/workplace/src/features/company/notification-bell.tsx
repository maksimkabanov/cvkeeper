import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ActionIcon, Indicator, Popover, ScrollArea, Stack, Text } from "@mantine/core";
import { Bell } from "lucide-react";
import { NotificationsService } from "@repo/api-client";
import { cn } from "@repo/ui/lib/utils";
import { useProfileT } from "../profile-data/i18n";
import { offeredPath, offeredReviewPath } from "./offered-profiles";
import { reviewPath } from "./revision-notice";
import { useCompany } from "./use-company";

export type Told = Awaited<ReturnType<typeof NotificationsService.notificationsControllerList>>["items"][number];

const POLL_MS = 60_000;

/** The page where one goes on with it. */
export const targetOf = ({ type, profile }: Told) => {
  if (type === "REVISION_PROPOSED") return reviewPath(profile.id);
  if (type === "DRAFT_SENT") return offeredReviewPath(profile.id);
  if (type === "DRAFT_REJECTED") return offeredPath(profile.id);
  return `/profiles/${encodeURIComponent(profile.id)}`;
};

/** What the user of a company was told: asked for now and then while the tab is in sight. */
function useNotifications() {
  const [items, setItems] = useState<Told[]>([]);
  /** An answer from before a change made here is out of date. */
  const latest = useRef(0);

  const load = useCallback(() => {
    const request = ++latest.current;
    // Without an answer the next one tells
    NotificationsService.notificationsControllerList().then(
      (list) => request === latest.current && setItems(list.items),
      () => {},
    );
  }, []);

  useEffect(() => {
    load();
    const refresh = () => {
      if (document.visibilityState === "visible") load();
    };
    const timer = setInterval(refresh, POLL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [load]);

  const markRead = () => {
    const ids = items.filter(({ read }) => !read).map(({ id }) => id);
    if (ids.length === 0) return;
    latest.current++;
    setItems((current) => current.map((item) => ({ ...item, read: true })));
    NotificationsService.notificationsControllerMarkRead({ ids }).catch(() => {});
  };

  return { items, markRead };
}

/** Only for accounts of a company: nobody else is told anything. */
export function NotificationBell() {
  const { status } = useCompany();
  return status?.enabled && status.company ? <OpenBell /> : null;
}

function OpenBell() {
  const { tr, locale } = useProfileT();
  const { items, markRead } = useNotifications();
  const [opened, setOpened] = useState(false);
  /** Those that were new when the list was opened: they stay marked while it is open. */
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const unread = items.filter(({ read }) => !read).length;

  const change = (open: boolean) => {
    setOpened(open);
    if (!open) return;
    setFresh(new Set(items.filter(({ read }) => !read).map(({ id }) => id)));
    markRead();
  };

  return (
    <Popover opened={opened} onChange={change} position="bottom-start" width={320} shadow="md" withinPortal trapFocus returnFocus>
      <Indicator label={unread} size={16} disabled={unread === 0} offset={6} color="red.8">
        <Popover.Target>
          <ActionIcon
            variant="subtle"
            color="gray"
            size={40}
            onClick={() => change(!opened)}
            aria-label={unread > 0 ? tr("company.bell.unread", { count: unread }) : tr("company.bell.title")}
          >
            <Bell size={18} />
          </ActionIcon>
        </Popover.Target>
      </Indicator>
      <Popover.Dropdown p="xs" maw="calc(100vw - 16px)" aria-label={tr("company.bell.title")}>
        {items.length === 0 ? (
          <Text size="sm" p="xs" tabIndex={-1} data-autofocus>
            {tr("company.bell.empty")}
          </Text>
        ) : (
          <ScrollArea.Autosize mah="60vh">
            <Stack gap={2}>
              {items.map((item) => (
                <Link
                  key={item.id}
                  to={targetOf(item)}
                  onClick={() => setOpened(false)}
                  className={cn("block rounded-md px-3 py-2 hover:bg-muted", fresh.has(item.id) && "bg-primary/10")}
                >
                  <Text size="sm" className="wrap-anywhere">
                    {tr(`company.bell.types.${item.type}`, { name: item.profile.employeeName ?? "" })}
                  </Text>
                  <Text size="xs" className="wrap-anywhere">
                    {item.profile.title}
                    {" · "}
                    {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(
                      new Date(item.createdAt),
                    )}
                  </Text>
                </Link>
              ))}
            </Stack>
          </ScrollArea.Autosize>
        )}
      </Popover.Dropdown>
    </Popover>
  );
}
