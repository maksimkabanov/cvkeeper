import { useState } from "react";
import { Link } from "react-router";
import { ActionIcon, Indicator, Popover, ScrollArea, Stack, Text } from "@mantine/core";
import { type QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { NotificationsService } from "@repo/api-client";
import { cn } from "@repo/ui/lib/utils";
import { useInfiniteList } from "../lists/infinite-list";
import { LoadMore } from "../lists/load-more";
import { useProfileT } from "../profile-data/i18n";
import { offeredPath, offeredReviewPath } from "./offered-profiles";
import { reviewPath } from "./revision-notice";
import { putQueryData, whileVisible } from "../queries/query-changes";
import { useCompany } from "./use-company";

type Told = Awaited<ReturnType<typeof NotificationsService.notificationsControllerList>>["items"][number];

const POLL_MS = 60_000;
const PAGE = 20;
const UNREAD = ["company", "notifications", "unread"];

/** The page where one goes on with it. */
const targetOf = ({ type, profile }: Told) => {
  if (type === "REVISION_PROPOSED") return reviewPath(profile.id);
  if (type === "DRAFT_SENT") return offeredReviewPath(profile.id);
  if (type === "DRAFT_REJECTED") return offeredPath(profile.id);
  return `/profiles/${encodeURIComponent(profile.id)}`;
};

/** A page of what the user was told. What it shows is no longer new, though it is still marked as such in it. */
async function readPage(client: QueryClient, cursor: string | undefined, signal: AbortSignal) {
  const page = await NotificationsService.notificationsControllerList(PAGE, cursor, signal);
  const ids = page.items.filter(({ read }) => !read).map(({ id }) => id);
  if (ids.length > 0) {
    putQueryData<number>(client, UNREAD, page.unread - ids.length);
    NotificationsService.notificationsControllerMarkRead({ ids }).catch(() => {});
  }
  return page;
}

/** Only for accounts of a company: nobody else is told anything. */
export function NotificationBell() {
  const { status } = useCompany();
  return status?.enabled && status.company ? <OpenBell /> : null;
}

function OpenBell() {
  const { tr } = useProfileT();
  const [opened, setOpened] = useState(false);
  /** Of all that was told, not only of what the list has loaded. Asked for now and then while the tab is in sight. */
  const { data: unread = 0 } = useQuery({
    queryKey: UNREAD,
    queryFn: async () => (await NotificationsService.notificationsControllerList(1)).unread,
    ...whileVisible(POLL_MS),
  });

  return (
    <Popover opened={opened} onChange={setOpened} position="bottom-start" width={320} shadow="md" withinPortal trapFocus returnFocus>
      <Indicator label={unread > 99 ? "99+" : unread} size={16} disabled={unread === 0} offset={6} color="red.8">
        <Popover.Target>
          <ActionIcon
            variant="subtle"
            color="gray"
            size={40}
            onClick={() => setOpened(!opened)}
            aria-label={unread > 0 ? tr("company.bell.unread", { count: unread }) : tr("company.bell.title")}
          >
            <Bell size={18} />
          </ActionIcon>
        </Popover.Target>
      </Indicator>
      <Popover.Dropdown p="xs" maw="calc(100vw - 16px)" aria-label={tr("company.bell.title")}>
        <ToldList onGo={() => setOpened(false)} />
      </Popover.Dropdown>
    </Popover>
  );
}

/** Loaded anew each time the bell is opened. */
function ToldList({ onGo }: { onGo: () => void }) {
  const { tr, locale } = useProfileT();
  const client = useQueryClient();
  const { items, hasMore, loading, failed, loadMore, reload } = useInfiniteList<Told>(
    ["company", "notifications", "list"],
    (cursor, signal) => readPage(client, cursor, signal),
  );

  return (
    // Has the focus before there is anything to choose
    <div tabIndex={-1} data-autofocus className="outline-none">
      {items?.length === 0 && (
        <Text size="sm" p="xs">
          {tr("company.bell.empty")}
        </Text>
      )}
      <ScrollArea.Autosize mah="60vh">
        <Stack gap={2}>
          {items?.map((item) => (
            <Link
              key={item.id}
              to={targetOf(item)}
              onClick={onGo}
              className={cn("block rounded-md px-3 py-2 hover:bg-muted", !item.read && "bg-primary/10")}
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
        <LoadMore
          hasMore={hasMore || !items}
          loading={loading}
          failed={failed}
          onLoadMore={items ? loadMore : reload}
        />
      </ScrollArea.Autosize>
    </div>
  );
}
