import { useCallback, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Alert, Anchor, Badge, Button, Center, Group, Loader, Stack, Table, Text, TextInput, Title } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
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
        <Anchor component={Link} to="/admin/plan-requests" size="sm" ml="auto">
          {tr("admin.planRequests.title")}
        </Anchor>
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
        <Table.ScrollContainer minWidth={640}>
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{tr("admin.users.name")}</Table.Th>
                <Table.Th>{tr("admin.users.email")}</Table.Th>
                <Table.Th>{tr("admin.users.registered")}</Table.Th>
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
