import { useCallback, useState } from "react";
import { Navigate } from "react-router-dom";
import { Alert, Button, Center, Loader, Stack, Table, Text, Title } from "@mantine/core";
import { AdminService } from "@repo/api-client";
import { useInfiniteList, type FetchPage } from "../features/lists/infinite-list";
import { LoadMore } from "../features/lists/load-more";
import { PlanDialog } from "../features/admin/components/plan-dialog";
import { useAdminT } from "../features/admin/i18n";
import { totalOf, useTellWaiting } from "../features/admin/waiting";
import { usePageTitle } from "../features/page-title/use-page-title";
import { isCompanyPlan } from "../features/plans/model/company-plans";
import { priceText } from "../features/plans/model/offer";
import { statusOf } from "../features/profile-data/api";

type RequestsPage = Awaited<ReturnType<typeof AdminService.adminControllerPlanRequestsPage>>;
type PlanRequest = RequestsPage["items"][number];

/** Who waits for a paid plan and has got none since they asked, for an admin only (see `AdminUsersPage`). */
export default function AdminPlanRequestsPage() {
  const { tr, locale } = useAdminT();
  usePageTitle(tr("admin.planRequests.title"));
  const [totals, setTotals] = useState<RequestsPage["totals"]>();
  useTellWaiting("plan-requests", totals && totalOf(totals));
  const [forbidden, setForbidden] = useState(false);
  /** The request being answered with a plan. */
  const [giving, setGiving] = useState<PlanRequest>();

  const fetchPage = useCallback<FetchPage<PlanRequest>>(async (cursor) => {
    try {
      const page = await AdminService.adminControllerPlanRequestsPage(undefined, cursor);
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
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });

  return (
    <Stack gap="lg" maw={1100}>
      <div>
        <Title order={1} size="h2">{tr("admin.planRequests.title")}</Title>
        <Text c="dimmed" mt={4}>
          {totals?.map(({ plan, count }) => `${tr(`plans.${plan}.name`)}: ${count}`).join(" · ") ??
            "\u00a0"}
        </Text>
      </div>

      {requests?.some(({ holder }) => holder === null) && (
        <Alert color="yellow">{tr("admin.planRequests.holderUnknown")}</Alert>
      )}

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
        <Table.ScrollContainer minWidth={980}>
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{tr("admin.users.name")}</Table.Th>
                <Table.Th>{tr("admin.users.email")}</Table.Th>
                <Table.Th>{tr("admin.planRequests.plan")}</Table.Th>
                <Table.Th>{tr("admin.planRequests.price")}</Table.Th>
                <Table.Th>{tr("admin.planRequests.current")}</Table.Th>
                <Table.Th>{tr("admin.planRequests.source")}</Table.Th>
                <Table.Th>{tr("admin.planRequests.date")}</Table.Th>
                <Table.Th>{tr("admin.planRequests.answer")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {requests.map((request) => (
                <Table.Tr key={request.id}>
                  <Table.Td>{request.name}</Table.Td>
                  <Table.Td>
                    <Text size="sm">{request.email}</Text>
                    {request.holder?.company && (
                      <Text size="xs" c="dimmed">
                        {request.holder.company}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td>{tr(`plans.${request.plan}.name`)}</Table.Td>
                  <Table.Td>
                    {priceText(request.priceCents, locale)}
                    {isCompanyPlan(request.plan) && (
                      <Text size="xs" c="dimmed">
                        {tr("plans.withoutVat")}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td>
                    {request.plans.length === 0 && <Text size="sm">{tr("plans.FREE.name")}</Text>}
                    {request.plans.map(({ plan, endsAt }) => (
                      <Text key={plan} size="sm">
                        {endsAt
                          ? tr("plans.until", { plan: tr(`plans.${plan}.name`), date: day.format(new Date(endsAt)) })
                          : tr(`plans.${plan}.name`)}
                      </Text>
                    ))}
                  </Table.Td>
                  <Table.Td>{tr(`admin.planRequests.sources.${request.source}`)}</Table.Td>
                  <Table.Td>{date.format(new Date(request.createdAt))}</Table.Td>
                  <Table.Td>
                    <Button
                      size="xs"
                      variant="default"
                      disabled={!request.holder}
                      aria-label={tr("admin.planRequests.giveTo", { email: request.email })}
                      onClick={() => setGiving(request)}
                    >
                      {tr("admin.planRequests.give")}
                    </Button>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}

      {giving?.holder && (
        <PlanDialog
          user={{
            id: giving.holder.id,
            email: giving.holder.email,
            plans: giving.plans,
            company: giving.holder.company === null ? undefined : { name: giving.holder.company },
          }}
          wanted={giving.plan}
          // Other requests of the person, or of the company, are answered with it
          onChanged={list.reload}
          onClose={() => setGiving(undefined)}
        />
      )}

      {requests && (
        <LoadMore hasMore={list.hasMore} loading={list.loading} failed={list.failed} onLoadMore={list.loadMore} />
      )}
    </Stack>
  );
}
