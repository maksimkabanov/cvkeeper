import { useCallback, useState } from "react";
import { Navigate } from "react-router-dom";
import { Alert, Anchor, Badge, Button, Card, Center, Group, Loader, SegmentedControl, Stack, Text, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { AuthService } from "@repo/api-client";
import { AdminLinks } from "../features/admin/admin-links";
import { useInfiniteList, type FetchPage } from "../features/lists/infinite-list";
import { LoadMore } from "../features/lists/load-more";
import { usePageTitle } from "../features/page-title/use-page-title";
import { statusOf } from "../features/profile-data/api";
import { useProfileT } from "../features/profile-data/i18n";

type Feedback = Awaited<ReturnType<typeof AuthService.authControllerAdminFeedback>>["items"][number];

const STATES = ["open", "fixed", "all"] as const;
type State = (typeof STATES)[number];

const COLORS: Record<Feedback["type"], string> = { SUGGESTION: "blue", BUG: "red", OTHER: "gray" };

/** What users wrote to us, for an admin only (see `AdminUsersPage`). */
export default function AdminFeedbackPage() {
  const { tr, locale } = useProfileT();
  usePageTitle(tr("admin.feedback.title"));
  const [state, setState] = useState<State>("open");
  const [open, setOpen] = useState<number>();
  const [marking, setMarking] = useState<string>();
  const [forbidden, setForbidden] = useState(false);

  const fetchPage = useCallback<FetchPage<Feedback>>(
    async (cursor) => {
      try {
        const page = await AuthService.authControllerAdminFeedback(
          undefined,
          cursor,
          state === "all" ? undefined : state,
        );
        setOpen(page.open);
        return page;
      } catch (error) {
        if (statusOf(error) === 403) setForbidden(true);
        throw error;
      }
    },
    [state],
  );
  const list = useInfiniteList(fetchPage);
  const items = list.items;

  if (forbidden) return <Navigate to="/profiles" replace />;

  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });

  /** A marked item stays in the list until it is loaded again, so a wrong click can be undone. */
  const mark = async ({ id }: Feedback, fixed: boolean) => {
    setMarking(id);
    try {
      await AuthService.authControllerAdminMarkFeedback(id, { fixed });
      const fixedAt = fixed ? new Date().toISOString() : null;
      list.update((shown) => shown.map((item) => (item.id === id ? { ...item, fixedAt } : item)));
      setOpen((count) => count !== undefined ? count + (fixed ? -1 : 1) : count);
    } catch {
      notifications.show({ color: "red", message: tr("admin.feedback.markFailed") });
    } finally {
      setMarking(undefined);
    }
  };

  return (
    <Stack gap="lg" maw={900}>
      <Group justify="space-between" align="flex-end" gap="md">
        <div>
          <Title order={2}>{tr("admin.feedback.title")}</Title>
          <Text c="dimmed" mt={4}>
            {open === undefined ? "\u00a0" : tr("admin.feedback.openCount", { count: open })}
          </Text>
        </div>
        <AdminLinks />
      </Group>
      <SegmentedControl
        w="fit-content"
        value={state}
        onChange={(value) => setState(value as State)}
        data={STATES.map((value) => ({ value, label: tr(`admin.feedback.states.${value}`) }))}
        aria-label={tr("admin.feedback.state")}
      />

      {list.failed && items === undefined ? (
        <Alert color="red" title={tr("admin.feedback.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={list.reload}>
            {tr("lists.retry")}
          </Button>
        </Alert>
      ) : !items ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : items.length === 0 ? (
        <Text c="dimmed">{tr("admin.feedback.empty")}</Text>
      ) : (
        items.map((item) => (
          <Card key={item.id} component="article" withBorder radius="lg" padding="md">
            <Stack gap="sm">
              <Group justify="space-between" gap="sm">
                <Group gap="xs">
                  <Badge color={COLORS[item.type]} variant="light">
                    {tr(`feedback.types.${item.type}`)}
                  </Badge>
                  {item.fixedAt && (
                    <Badge color="green" variant="light">
                      {tr("admin.feedback.fixedAt", { date: date.format(new Date(item.fixedAt)) })}
                    </Badge>
                  )}
                </Group>
                <Text size="xs" c="dimmed">
                  {date.format(new Date(item.createdAt))}
                </Text>
              </Group>
              <Text className="whitespace-pre-wrap wrap-anywhere">{item.text}</Text>
              <Group justify="space-between" align="flex-end" gap="sm">
                <Text size="xs" c="dimmed" className="min-w-0 flex-1 basis-60 wrap-anywhere">
                  {item.name}{" · "}
                  <Anchor href={`mailto:${item.email}`} size="xs">
                    {item.email}
                  </Anchor>
                  <br />
                  {[item.page, item.version, item.language, item.viewport].join(" · ")}
                  <br />
                  {item.browser}
                </Text>
                <Button
                  size="xs"
                  variant={item.fixedAt ? "default" : "filled"}
                  loading={marking === item.id}
                  disabled={marking !== undefined && marking !== item.id}
                  onClick={() => void mark(item, !item.fixedAt)}
                >
                  {tr(item.fixedAt ? "admin.feedback.reopen" : "admin.feedback.fix")}
                </Button>
              </Group>
            </Stack>
          </Card>
        ))
      )}

      {items && (
        <LoadMore hasMore={list.hasMore} loading={list.loading} failed={list.failed} onLoadMore={list.loadMore} />
      )}
    </Stack>
  );
}
