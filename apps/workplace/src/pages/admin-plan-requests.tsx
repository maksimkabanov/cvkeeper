import { useCallback, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Alert, Anchor, Button, Center, Group, Loader, Stack, Table, Text, Title } from "@mantine/core";
import { AuthService } from "@repo/api-client";
import { useInfiniteList, type FetchPage } from "../features/lists/infinite-list";
import { LoadMore } from "../features/lists/load-more";
import { usePageTitle } from "../features/page-title/use-page-title";
import { priceText } from "../features/plans/model/offer";
import { statusOf } from "../features/profile-data/api";
import { useProfileT } from "../features/profile-data/i18n";

type RequestsPage = Awaited<ReturnType<typeof AuthService.authControllerAdminPlanRequests>>;
type PlanRequest = RequestsPage["items"][number];

/** Who asked for a paid plan, for an admin only (see `AdminUsersPage`). */
export default function AdminPlanRequestsPage() {
  const { tr, locale } = useProfileT();
  usePageTitle(tr("admin.planRequests.title"));
  const [totals, setTotals] = useState<RequestsPage["totals"]>();
  const [forbidden, setForbidden] = useState(false);

  const fetchPage = useCallback<FetchPage<PlanRequest>>(async (cursor) => {
    try {
      const page = await AuthService.authControllerAdminPlanRequests(undefined, cursor);
      setTotals(page.totals);
      return page;
    } catch (error) {
      if (statusOf(error) === 403) setForbidden(true);
      throw error;
    }
  }, []);
  const list = useInfiniteList(fetchPage);
  const requests = list.items;

  if (forbidden) return <Navigate to="/profiles" replace />;

  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });

  return (
    <Stack gap="lg" maw={1100}>
      <Group justify="space-between" align="flex-end" gap="md">
        <div>
          <Title order={2}>{tr("admin.planRequests.title")}</Title>
          <Text c="dimmed" mt={4}>
            {totals?.map(({ plan, count }) => `${tr(`plans.${plan}.name`)}: ${count}`).join(" · ") ??
              "\u00a0"}
          </Text>
        </div>
        <Anchor component={Link} to="/admin/users" size="sm">
          {tr("admin.users.title")}
        </Anchor>
      </Group>

      {list.failed && requests === undefined ? (
        <Alert color="red" title={tr("admin.planRequests.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={list.reload}>
            {tr("lists.retry")}
          </Button>
        </Alert>
      ) : !requests ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : requests.length === 0 ? (
        <Text c="dimmed">{tr("admin.planRequests.empty")}</Text>
      ) : (
        <Table.ScrollContainer minWidth={760}>
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{tr("admin.users.name")}</Table.Th>
                <Table.Th>{tr("admin.users.email")}</Table.Th>
                <Table.Th>{tr("admin.planRequests.plan")}</Table.Th>
                <Table.Th>{tr("admin.planRequests.price")}</Table.Th>
                <Table.Th>{tr("admin.planRequests.source")}</Table.Th>
                <Table.Th>{tr("admin.planRequests.date")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {requests.map((request) => (
                <Table.Tr key={request.id}>
                  <Table.Td>{request.name}</Table.Td>
                  <Table.Td>{request.email}</Table.Td>
                  <Table.Td>{tr(`plans.${request.plan}.name`)}</Table.Td>
                  <Table.Td>{priceText(request.priceCents, locale)}</Table.Td>
                  <Table.Td>{tr(`admin.planRequests.sources.${request.source}`)}</Table.Td>
                  <Table.Td>{date.format(new Date(request.createdAt))}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}

      {requests && (
        <LoadMore hasMore={list.hasMore} loading={list.loading} failed={list.failed} onLoadMore={list.loadMore} />
      )}
    </Stack>
  );
}
