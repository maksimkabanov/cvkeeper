import { useCallback, useState } from "react";
import { Navigate } from "react-router-dom";
import { Alert, Badge, Button, Center, CopyButton, Group, Loader, Stack, Table, Text, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { Check, Copy, Plus } from "lucide-react";
import { AdminService } from "@repo/api-client";
import { InvitationDialog, type AdminInvitation } from "../features/admin/components/invitation-dialog";
import { useAdminT } from "../features/admin/i18n";
import { useInfiniteList, type FetchPage } from "../features/lists/infinite-list";
import { LoadMore } from "../features/lists/load-more";
import { usePageTitle } from "../features/page-title/use-page-title";
import { durationText, invitationAddress } from "../features/plans/model/invitation";
import { statusOf } from "../features/profile-data/api";

/** Why a link takes nobody any more, as a key under `admin.invitations`; `undefined` while it works. */
function endOf({ revokedAt, expiresAt, uses, maxUses }: AdminInvitation) {
  if (revokedAt) return "stopped";
  if (new Date(expiresAt) <= new Date()) return "ended";
  return uses >= maxUses ? "full" : undefined;
}

/** The links that give a plan, for an admin only (see `AdminUsersPage`). */
export default function AdminPlanInvitationsPage() {
  const { tr, locale } = useAdminT();
  usePageTitle(tr("admin.invitations.title"));
  const [forbidden, setForbidden] = useState(false);
  const [making, setMaking] = useState(false);

  const fetchPage = useCallback<FetchPage<AdminInvitation>>(async (cursor) => {
    try {
      return await AdminService.adminControllerPlanInvitationsPage(undefined, cursor);
    } catch (error) {
      if (statusOf(error) === 403) setForbidden(true);
      throw error;
    }
  }, []);
  const list = useInfiniteList(fetchPage);
  const invitations = list.items;

  if (forbidden) return <Navigate to="/profiles" replace />;

  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });

  const stop = async ({ id }: AdminInvitation) => {
    try {
      await AdminService.adminControllerRevokePlanInvitation(id);
      const revokedAt = new Date().toISOString();
      list.update((shown) => shown.map((item) => (item.id === id ? { ...item, revokedAt } : item)));
    } catch {
      notifications.show({ color: "red", message: tr("admin.invitations.stopFailed") });
    }
  };
  const askToStop = (invitation: AdminInvitation) =>
    modals.openConfirmModal({
      title: tr("admin.invitations.stopTitle"),
      children: <Text size="sm">{tr("admin.invitations.stopText")}</Text>,
      labels: { confirm: tr("admin.invitations.stop"), cancel: tr("admin.users.resetCancel") },
      confirmProps: { color: "red" },
      onConfirm: () => void stop(invitation),
    });

  return (
    <Stack gap="lg" maw={1100}>
      <Group justify="space-between">
        <Title order={1} size="h2">{tr("admin.invitations.title")}</Title>
        <Button leftSection={<Plus size={16} />} disabled={!invitations} onClick={() => setMaking(true)}>
          {tr("admin.invitations.create")}
        </Button>
      </Group>

      {list.failed && invitations === undefined ? (
        <Alert color="red" title={tr("admin.invitations.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={list.reload}>
            {tr("lists.retry")}
          </Button>
        </Alert>
      ) : !invitations ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : invitations.length === 0 ? (
        <Text c="dimmed">{tr("admin.invitations.empty")}</Text>
      ) : (
        <Table.ScrollContainer minWidth={700}>
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{tr("admin.plans.plan")}</Table.Th>
                <Table.Th>{tr("admin.plans.duration")}</Table.Th>
                <Table.Th>{tr("admin.invitations.uses")}</Table.Th>
                <Table.Th>{tr("admin.invitations.until")}</Table.Th>
                <Table.Th>{tr("admin.invitations.link")}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {invitations.map((invitation) => {
                const end = endOf(invitation);
                return (
                  <Table.Tr key={invitation.id}>
                    <Table.Td>{tr(`plans.${invitation.plan}.name`)}</Table.Td>
                    <Table.Td>{durationText(invitation.duration, locale)}</Table.Td>
                    <Table.Td>
                      {tr("admin.invitations.usesOf", { uses: invitation.uses, max: invitation.maxUses })}
                    </Table.Td>
                    <Table.Td>{date.format(new Date(invitation.expiresAt))}</Table.Td>
                    <Table.Td>
                      {end ? (
                        <Badge color="gray" variant="light">{tr(`admin.invitations.${end}`)}</Badge>
                      ) : (
                        <Group gap="xs" wrap="nowrap">
                          <CopyButton value={invitationAddress(invitation.code)}>
                            {({ copied, copy }) => (
                              <Button
                                size="xs"
                                variant="default"
                                leftSection={copied ? <Check size={14} /> : <Copy size={14} />}
                                onClick={copy}
                              >
                                {tr(copied ? "admin.invitations.copied" : "admin.invitations.copy")}
                              </Button>
                            )}
                          </CopyButton>
                          <Button size="xs" variant="light" color="red" onClick={() => askToStop(invitation)}>
                            {tr("admin.invitations.stop")}
                          </Button>
                        </Group>
                      )}
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}

      {making && (
        <InvitationDialog
          onMade={(invitation) => list.update((shown) => [invitation, ...shown])}
          onClose={() => setMaking(false)}
        />
      )}

      {invitations && (
        <LoadMore hasMore={list.hasMore} loading={list.loading} failed={list.failed} onLoadMore={list.loadMore} />
      )}
    </Stack>
  );
}
