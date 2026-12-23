import { useCallback, useState } from "react";
import { Navigate } from "react-router-dom";
import { Alert, Badge, Button, Center, Group, Loader, Stack, Table, Text, TextInput, Title } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { Search } from "lucide-react";
import { AuthService } from "@repo/api-client";
import { statusOf } from "../features/profile-data/api";
import { usePageTitle } from "../features/page-title/use-page-title";
import { useInfiniteList, type FetchPage } from "../features/lists/infinite-list";
import { LoadMore } from "../features/lists/load-more";
import { useProfileT } from "../features/profile-data/i18n";

type AdminUser = Awaited<ReturnType<typeof AuthService.authControllerAdminUsers>>["items"][number];

/**
 * The accounts, for an admin only: reached by its address, as no menu leads
 * here. Anyone else is sent to the profiles, as from an unknown address.
 */
export default function AdminUsersPage() {
  const { tr, locale } = useProfileT();
  usePageTitle(tr("admin.users.title"));
  const [typed, setTyped] = useState("");
  const [search] = useDebouncedValue(typed.trim(), 300);
  /** The total of the search it came with: an older search may answer late. */
  const [total, setTotal] = useState<{ search: string; count: number }>();
  const [forbidden, setForbidden] = useState(false);
  /** The account an action runs for: one at a time. */
  const [busy, setBusy] = useState<{ id: string; action: "limits" | "sharing" }>();

  const fetchPage = useCallback<FetchPage<AdminUser>>(
    async (cursor) => {
      try {
        const page = await AuthService.authControllerAdminUsers(undefined, cursor, search || undefined);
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

  const resetLimits = async ({ id, email }: AdminUser) => {
    setBusy({ id, action: "limits" });
    try {
      await AuthService.authControllerAdminResetLimits(id);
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
      if (blocked) await AuthService.authControllerAdminBlockSharing(id);
      else await AuthService.authControllerAdminAllowSharing(id);
      const sharingBlockedAt = blocked ? new Date().toISOString() : null;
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
          <Title order={2}>{tr("admin.users.title")}</Title>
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
        <Table.ScrollContainer minWidth={820}>
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{tr("admin.users.name")}</Table.Th>
                <Table.Th>{tr("admin.users.email")}</Table.Th>
                <Table.Th>{tr("admin.users.registered")}</Table.Th>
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
                  </Table.Td>
                  <Table.Td>{date.format(new Date(user.createdAt))}</Table.Td>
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

      {users && (
        <LoadMore hasMore={list.hasMore} loading={list.loading} failed={list.failed} onLoadMore={list.loadMore} />
      )}
    </Stack>
  );
}
