import { useCallback, useState } from "react";
import { Navigate } from "react-router-dom";
import { Alert, Badge, Button, Center, Group, Loader, Stack, Table, Text, TextInput, Title } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { Search } from "lucide-react";
import { AdminService } from "@repo/api-client";
import { statusOf } from "../features/profile-data/api";
import { FeaturesDialog } from "../features/admin/components/features-dialog";
import { PlanDialog } from "../features/admin/components/plan-dialog";
import { useAdminT } from "../features/admin/i18n";
import { usePageTitle } from "../features/page-title/use-page-title";
import { useInfiniteList, type FetchPage } from "../features/lists/infinite-list";
import { LoadMore } from "../features/lists/load-more";

type AdminUser = Awaited<ReturnType<typeof AdminService.adminControllerUsers>>["items"][number];

/**
 * The accounts, for an admin only. One whose role was taken away meanwhile is
 * sent to the profiles, as from an unknown address.
 */
export default function AdminUsersPage() {
  const { tr, locale } = useAdminT();
  usePageTitle(tr("admin.users.title"));
  const [typed, setTyped] = useState("");
  const [search] = useDebouncedValue(typed.trim(), 300);
  /** The total of the search it came with: an older search may answer late. */
  const [total, setTotal] = useState<{ search: string; count: number }>();
  const [forbidden, setForbidden] = useState(false);
  /** The account an action runs for: one at a time. */
  const [busy, setBusy] = useState<{ id: string; action: "limits" | "sharing" }>();

  /** Whose plan is being changed. */
  const [planOf, setPlanOf] = useState<AdminUser>();
  /** Whose features are being changed. */
  const [featuresOf, setFeaturesOf] = useState<AdminUser>();

  const fetchPage = useCallback<FetchPage<AdminUser>>(
    async (cursor) => {
      try {
        const page = await AdminService.adminControllerUsers(undefined, cursor, search || undefined);
        setTotal({ search, count: page.total });
        return page;
      } catch (error) {
        if (statusOf(error) === 403) setForbidden(true);
        throw error;
      }
    },
    [search],
  );
  const list = useInfiniteList(fetchPage);
  const users = list.items;

  if (forbidden) return <Navigate to="/profiles" replace />;

  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });

  const day = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });

  const resetLimits = async ({ id, email }: AdminUser) => {
    setBusy({ id, action: "limits" });
    try {
      await AdminService.adminControllerResetLimits(id);
      notifications.show({ color: "green", message: tr("admin.users.resetDone", { email: email ?? "" }) });
    } catch {
      notifications.show({ color: "red", message: tr("admin.users.resetFailed") });
    } finally {
      setBusy(undefined);
    }
  };

  const setSharingBlocked = async ({ id, email }: AdminUser, blocked: boolean) => {
    setBusy({ id, action: "sharing" });
    try {
      if (blocked) await AdminService.adminControllerBlockSharing(id);
      else await AdminService.adminControllerAllowSharing(id);
      const sharingBlockedAt = blocked ? new Date().toISOString() : undefined;
      list.update((shown) => shown.map((user) => (user.id === id ? { ...user, sharingBlockedAt } : user)));
      notifications.show({
        color: "green",
        message: tr(blocked ? "admin.users.blockDone" : "admin.users.allowDone", { email: email ?? "" }),
      });
    } catch {
      notifications.show({ color: "red", message: tr("admin.users.sharingFailed") });
    } finally {
      setBusy(undefined);
    }
  };

  const askToBlock = (user: AdminUser) =>
    modals.openConfirmModal({
      title: tr("admin.users.blockTitle"),
      children: (
        <Text size="sm" className="wrap-anywhere">
          {tr("admin.users.blockText", { email: user.email ?? "" })}
        </Text>
      ),
      labels: { confirm: tr("admin.users.blockSharing"), cancel: tr("admin.users.resetCancel") },
      confirmProps: { color: "red" },
      onConfirm: () => void setSharingBlocked(user, true),
    });

  const askToReset = (user: AdminUser) =>
    modals.openConfirmModal({
      title: tr("admin.users.resetTitle"),
      children: (
        <Text size="sm" className="wrap-anywhere">
          {tr("admin.users.resetText", { email: user.email ?? "" })}
        </Text>
      ),
      labels: { confirm: tr("admin.users.resetConfirm"), cancel: tr("admin.users.resetCancel") },
      onConfirm: () => void resetLimits(user),
    });

  return (
    <Stack gap="lg" maw={1100}>
      <Group justify="space-between" align="flex-end" gap="md">
        <div>
          <Title order={1} size="h2">{tr("admin.users.title")}</Title>
          <Text c="dimmed" mt={4}>
            {total?.search === search
              ? tr(search ? "admin.users.found" : "admin.users.total", { count: total.count })
              : "\u00a0"}
          </Text>
        </div>
        <TextInput
          w={{ base: "100%", sm: 320 }}
          leftSection={<Search size={16} />}
          placeholder={tr("admin.users.search")}
          aria-label={tr("admin.users.search")}
          value={typed}
          onChange={(event) => setTyped(event.currentTarget.value)}
        />
      </Group>

      {users?.some(({ company }) => company === null) && <Alert color="yellow">{tr("admin.users.companiesUnknown")}</Alert>}

      {list.failed && users === undefined ? (
        <Alert color="red" title={tr("admin.users.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={list.reload}>
            {tr("lists.retry")}
          </Button>
        </Alert>
      ) : !users ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : users.length === 0 ? (
        <Text c="dimmed">{tr("admin.users.empty")}</Text>
      ) : (
        <Table.ScrollContainer minWidth={1120}>
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{tr("admin.users.name")}</Table.Th>
                <Table.Th>{tr("admin.users.email")}</Table.Th>
                <Table.Th>{tr("admin.users.registered")}</Table.Th>
                <Table.Th>{tr("admin.plans.plan")}</Table.Th>
                <Table.Th>{tr("admin.features.column")}</Table.Th>
                <Table.Th>{tr("admin.users.limits")}</Table.Th>
                <Table.Th>{tr("admin.users.sharing")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {users.map((user) => (
                <Table.Tr key={user.id}>
                  <Table.Td>{user.name}</Table.Td>
                  <Table.Td>
                    <Group gap="xs" wrap="nowrap">
                      <Text size="sm">{user.email}</Text>
                      {!user.emailVerified && (
                        <Badge size="xs" color="gray" variant="light">
                          {tr("admin.users.unconfirmed")}
                        </Badge>
                      )}
                    </Group>
                    {user.company && (
                      <Text size="xs" c="dimmed">
                        {tr(user.company.owner ? "admin.users.ownerOf" : "admin.users.accountOf", {
                          company: user.company.name,
                        })}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td>{date.format(new Date(user.createdAt))}</Table.Td>
                  <Table.Td>
                    {user.company && !user.company.owner ? (
                      <Text size="sm">{tr("admin.plans.ofCompany")}</Text>
                    ) : (
                      <Group gap="xs" wrap="nowrap" justify="space-between">
                        <div>
                          {user.plans.length === 0 && <Text size="sm">{tr("plans.FREE.name")}</Text>}
                          {/* The best first: the others take over when it ends */}
                          {user.plans.map(({ plan, endsAt }) => (
                            <Text key={plan} size="sm">
                              {endsAt
                                ? tr("plans.until", { plan: tr(`plans.${plan}.name`), date: day.format(new Date(endsAt)) })
                                : tr(`plans.${plan}.name`)}
                            </Text>
                          ))}
                        </div>
                        <Button
                          size="xs"
                          variant="default"
                          flex="none"
                          // Whether to give a plan of a person or of a company is not known
                          disabled={user.company === null}
                          aria-label={tr("admin.plans.changeOf", { email: user.email ?? "" })}
                          onClick={() => setPlanOf(user)}
                        >
                          {tr("admin.plans.change")}
                        </Button>
                      </Group>
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Group gap="xs" wrap="nowrap" justify="space-between">
                      <Text size="sm" c={user.features.length === 0 ? "dimmed" : undefined}>
                        {user.features.map((feature) => tr(`admin.features.${feature}.name`)).join(", ") ||
                          tr("admin.features.none")}
                      </Text>
                      <Button
                        size="xs"
                        variant="default"
                        flex="none"
                        aria-label={tr("admin.features.changeOf", { email: user.email ?? "" })}
                        onClick={() => setFeaturesOf(user)}
                      >
                        {tr("admin.features.change")}
                      </Button>
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Button
                      size="xs"
                      variant="default"
                      loading={busy?.id === user.id && busy.action === "limits"}
                      disabled={busy !== undefined}
                      onClick={() => askToReset(user)}
                    >
                      {tr("admin.users.resetLimits")}
                    </Button>
                  </Table.Td>
                  <Table.Td>
                    <Group gap="xs" wrap="nowrap">
                      <Button
                        size="xs"
                        variant="default"
                        loading={busy?.id === user.id && busy.action === "sharing"}
                        disabled={busy !== undefined}
                        onClick={() =>
                          user.sharingBlockedAt ? void setSharingBlocked(user, false) : askToBlock(user)
                        }
                      >
                        {tr(user.sharingBlockedAt ? "admin.users.allowSharing" : "admin.users.blockSharing")}
                      </Button>
                      {user.sharingBlockedAt && (
                        <Badge size="xs" color="red" variant="light">
                          {tr("admin.users.blocked")}
                        </Badge>
                      )}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}

      {featuresOf && (
        <FeaturesDialog
          user={featuresOf}
          onChanged={(features) =>
            list.update((shown) => shown.map((user) => (user.id === featuresOf.id ? { ...user, features } : user)))
          }
          onClose={() => setFeaturesOf(undefined)}
        />
      )}

      {planOf && (
        <PlanDialog
          user={planOf}
          onChanged={(plans) =>
            list.update((shown) => shown.map((user) => (user.id === planOf.id ? { ...user, plans } : user)))
          }
          onClose={() => setPlanOf(undefined)}
        />
      )}

      {users && (
        <LoadMore hasMore={list.hasMore} loading={list.loading} failed={list.failed} onLoadMore={list.loadMore} />
      )}
    </Stack>
  );
}
