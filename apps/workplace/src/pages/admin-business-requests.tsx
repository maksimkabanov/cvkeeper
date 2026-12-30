import { useCallback, useState } from "react";
import { Navigate } from "react-router";
import { Anchor, Badge, Button, Card, CopyButton, Group, SegmentedControl, Stack, Text, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { useMutation } from "@tanstack/react-query";
import { AdminService } from "@repo/api-client";
import { LoadFailed } from "../components/load-failed";
import { PageLoader } from "../components/page-loader";
import { InvitationDialog, type AdminInvitation } from "../features/admin/components/invitation-dialog";
import { useAdminT } from "../features/admin/i18n";
import { useTellWaiting } from "../features/admin/waiting";
import { useInfiniteList, type FetchPage } from "../features/lists/infinite-list";
import { LoadMore } from "../features/lists/load-more";
import { usePageTitle } from "../features/page-title/use-page-title";
import { invitationAddress } from "../features/plans/model/invitation";
import { priceText } from "../features/plans/model/offer";
import { statusOf } from "../features/profile-data/api";

type BusinessRequest = Awaited<ReturnType<typeof AdminService.adminControllerBusinessRequestsPage>>["items"][number];

const STATES = ["waiting", "answered", "all"] as const;
type State = (typeof STATES)[number];

/** Encoded, as a valid address may hold `?bcc=`, which a mail program would obey. */
const mailTo = (email: string) => `mailto:${encodeURIComponent(email)}`;

/** Companies that ask for a plan on the site, for an admin only (see `AdminUsersPage`). */
export default function AdminBusinessRequestsPage() {
  const { tr, locale } = useAdminT();
  usePageTitle(tr("admin.businessRequests.title"));
  const [state, setState] = useState<State>("waiting");
  const [waiting, setWaiting] = useState<number>();
  useTellWaiting("business-requests", waiting);
  const [forbidden, setForbidden] = useState(false);
  /** The request a link to a plan is being made for. */
  const [inviting, setInviting] = useState<BusinessRequest>();
  /** The links made here, by the request: the way to send one is an email. */
  const [links, setLinks] = useState<Record<string, AdminInvitation>>({});

  const fetchPage = useCallback<FetchPage<BusinessRequest>>(
    async (cursor, signal) => {
      try {
        const page = await AdminService.adminControllerBusinessRequestsPage(
          undefined,
          cursor,
          state === "all" ? undefined : state,
          signal,
        );
        setWaiting(page.waiting);
        return page;
      } catch (error) {
        if (statusOf(error) === 403) setForbidden(true);
        throw error;
      }
    },
    [state],
  );
  const list = useInfiniteList(["admin", "business-requests", state], fetchPage);
  const items = list.items;

  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });

  const countWaiting = (by: number) => setWaiting((count) => (count === undefined ? count : count + by));
  const onError = () => notifications.show({ color: "red", message: tr("admin.businessRequests.saveFailed") });

  /** A marked one stays in the list until it is loaded again, so a wrong click can be undone. */
  const marking = useMutation({
    mutationFn: ({ id, answered }: { id: string; answered: boolean }) =>
      AdminService.adminControllerMarkBusinessRequest(id, { answered }),
    onSuccess: (_, { id, answered }) => {
      const answeredAt = answered ? new Date().toISOString() : null;
      list.update((shown) => shown.map((item) => (item.id === id ? { ...item, answeredAt } : item)));
      countWaiting(answered ? -1 : 1);
    },
    onError,
  });

  const deleting = useMutation({
    mutationFn: ({ id }: BusinessRequest) => AdminService.adminControllerDeleteBusinessRequest(id),
    onSuccess: (_, { id, answeredAt }) => {
      list.update((shown) => shown.filter((item) => item.id !== id));
      if (!answeredAt) countWaiting(-1);
    },
    onError,
  });
  const busy = marking.isPending ? marking.variables.id : deleting.isPending ? deleting.variables.id : undefined;

  if (forbidden) return <Navigate to="/profiles" replace />;

  const askToDelete = (request: BusinessRequest) =>
    modals.openConfirmModal({
      title: tr("admin.businessRequests.deleteTitle"),
      children: <Text size="sm">{tr("admin.businessRequests.deleteText", { company: request.company })}</Text>,
      labels: { confirm: tr("admin.businessRequests.delete"), cancel: tr("admin.users.resetCancel") },
      confirmProps: { color: "red" },
      onConfirm: () => deleting.mutate(request),
    });

  return (
    <Stack gap="lg" maw={900}>
      <div>
        <Title order={1} size="h2">{tr("admin.businessRequests.title")}</Title>
        <Text c="dimmed" mt={4}>
          {waiting === undefined ? "\u00a0" : tr("admin.businessRequests.waitingCount", { count: waiting })}
        </Text>
      </div>
      <SegmentedControl
        w="fit-content"
        value={state}
        onChange={(value) => setState(value as State)}
        data={STATES.map((value) => ({ value, label: tr(`admin.businessRequests.states.${value}`) }))}
        aria-label={tr("admin.businessRequests.state")}
      />

      {list.failed && items === undefined ? (
        <LoadFailed title={tr("admin.businessRequests.loadFailed")} onRetry={list.reload} />
      ) : !items ? (
        <PageLoader />
      ) : items.length === 0 ? (
        <Text c="dimmed">{tr("admin.businessRequests.empty")}</Text>
      ) : (
        items.map((item) => (
          <Card key={item.id} component="article" withBorder radius="lg" padding="md">
            <Stack gap="sm">
              <Group justify="space-between" gap="sm">
                {/* A stranger wrote all of this: text only, no address of theirs is a link but the email */}
                <Title order={2} size="h4" className="wrap-anywhere">{item.company}</Title>
                <Text size="xs" c="dimmed">
                  {date.format(new Date(item.createdAt))}
                </Text>
              </Group>
              <Text size="sm" className="wrap-anywhere">
                {[item.name, item.position].filter(Boolean).join(", ")}
                {" · "}
                <Anchor href={mailTo(item.email)} size="sm">
                  {item.email}
                </Anchor>
                {item.website && ` · ${item.website}`}
              </Text>
              <Group gap="xs">
                <Badge variant="light">
                  {item.plan ? tr(`plans.${item.plan}.name`) : tr("admin.businessRequests.larger")}
                </Badge>
                {item.tasks.map((task) => (
                  <Badge key={task} color="gray" variant="light" tt="none">
                    {tr(`admin.businessRequests.tasks.${task}`)}
                  </Badge>
                ))}
                {item.answeredAt && (
                  <Badge color="green" variant="light">
                    {tr("admin.businessRequests.answeredAt", { date: date.format(new Date(item.answeredAt)) })}
                  </Badge>
                )}
              </Group>
              {item.comment && <Text className="whitespace-pre-wrap wrap-anywhere">{item.comment}</Text>}
              <Text size="xs" c="dimmed">
                {item.priceCents !== null &&
                  `${tr("admin.businessRequests.price", { price: priceText(item.priceCents, locale) })} · `}
                {tr("admin.businessRequests.language", { language: item.language })}
              </Text>
              <Group gap="xs">
                <Button size="xs" component="a" href={mailTo(item.email)} variant="default">
                  {tr("admin.businessRequests.write")}
                </Button>
                {links[item.id] ? (
                  <CopyButton value={invitationAddress(links[item.id].code)}>
                    {({ copied, copy }) => (
                      <Button size="xs" variant="default" onClick={copy}>
                        {tr(copied ? "admin.invitations.copied" : "admin.invitations.copy")}
                      </Button>
                    )}
                  </CopyButton>
                ) : (
                  <Button size="xs" variant="default" onClick={() => setInviting(item)}>
                    {tr("admin.businessRequests.invite")}
                  </Button>
                )}
                <Button
                  size="xs"
                  variant={item.answeredAt ? "default" : "filled"}
                  loading={busy === item.id}
                  disabled={busy !== undefined && busy !== item.id}
                  onClick={() => marking.mutate({ id: item.id, answered: !item.answeredAt })}
                >
                  {tr(item.answeredAt ? "admin.businessRequests.reopen" : "admin.businessRequests.answer")}
                </Button>
                <Button
                  size="xs"
                  variant="subtle"
                  color="red"
                  disabled={busy !== undefined}
                  onClick={() => askToDelete(item)}
                >
                  {tr("admin.businessRequests.delete")}
                </Button>
              </Group>
            </Stack>
          </Card>
        ))
      )}

      {inviting && (
        <InvitationDialog
          initialPlan={inviting.plan ?? "COMPANY_300"}
          onMade={(invitation) => setLinks((made) => ({ ...made, [inviting.id]: invitation }))}
          onClose={() => setInviting(undefined)}
        />
      )}

      {items && (
        <LoadMore hasMore={list.hasMore} loading={list.loading} failed={list.failed} onLoadMore={list.loadMore} />
      )}
    </Stack>
  );
}
