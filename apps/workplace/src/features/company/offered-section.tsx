import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router";
import { ActionIcon, Alert, Anchor, Badge, Button, Card, Group, SimpleGrid, Stack, Text, TextInput, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { Plus, Trash2 } from "lucide-react";
import { ProfileDataService, ProfileDraftsService } from "@repo/api-client";
import { LoadFailed } from "../../components/load-failed";
import { firstFew, useInfiniteList } from "../lists/infinite-list";
import { LoadMore } from "../lists/load-more";
import { PagedSelect } from "../lists/paged-select";
import { statusOf } from "../profile-data/api";
import { useProfileT } from "../profile-data/i18n";
import { titleSchema } from "../profile-data/model/schema";
import type { JsonResume, ProfileDataSummary } from "../profile-data/model/types";
import { Modal } from "../windows/windows";
import { offeredPath, pathOfOffered } from "./offered-profiles";
import { useCompany } from "./use-company";

const COLORS = { DRAFT: "gray", PENDING: "blue", REJECTED: "yellow" } as const;

/**
 * New profiles employees offer the company: for a manager those to decide on, for an employee their own. `first` is the
 * profile a new one starts from unless another is chosen; without it the company shares none.
 */
export function OfferedSection({ first }: { first?: ProfileDataSummary }) {
  const { status } = useCompany();
  return status?.enabled && status.company ? <Offered first={first} /> : null;
}

function Offered({ first }: { first?: ProfileDataSummary }) {
  const { tr } = useProfileT();
  const { status, onlyReads } = useCompany();
  const role = status?.company?.role;
  /** How many there are, and how many an employee may have at a time. */
  const [{ total, limit }, setRoom] = useState({ total: 0, limit: 0 });
  const { items, hasMore, loading, failed, loadMore, reload } = useInfiniteList(["company", "offered"], async (cursor, signal) => {
    const page = await ProfileDraftsService.profileDraftsControllerList(firstFew(cursor), cursor, signal);
    setRoom({ total: page.total, limit: page.limit });
    return page;
  });
  const [starting, setStarting] = useState(false);

  const remove = (id: string, title: string) =>
    modals.openConfirmModal({
      title: tr("company.offered.deleteTitle"),
      children: (
        <Text size="sm" className="wrap-anywhere">
          {tr("company.offered.deleteText", { title })}
        </Text>
      ),
      labels: { confirm: tr("profiles.delete"), cancel: tr("company.cancel") },
      confirmProps: { color: "red" },
      onConfirm: () =>
        void ProfileDraftsService.profileDraftsControllerRemove(id)
          .catch((error: unknown) => {
            // Decided on or deleted already: the list tells
            if (statusOf(error) !== 404) notifications.show({ color: "red", message: tr("profiles.errorGeneric") });
          })
          .then(reload),
    });

  if (failed && !items) {
    return (
      <LoadFailed title={tr("company.offered.loadFailed")} onRetry={reload} />
    );
  }
  // A manager hears of it only when there is something to decide
  if (!items || (!onlyReads && items.length === 0)) return null;
  const full = total >= limit;

  return (
    <section>
      <Group justify="space-between" align="flex-end" gap="sm" mb="sm">
        <div className="min-w-0 flex-[1_1_18rem]">
          <Title order={2} size="h4">
            {tr(`company.offered.${onlyReads ? "title" : "titleForManager"}`)}
          </Title>
          {onlyReads && (
            <Text size="sm" c="dimmed">
              {tr(full ? "company.offered.full" : "company.offered.description", { limit })}
            </Text>
          )}
        </div>
        {onlyReads && !full && (
          <Button variant="default" leftSection={<Plus size={16} />} onClick={() => setStarting(true)}>
            {tr("company.offered.start")}
          </Button>
        )}
      </Group>
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        {items.map((item) => (
          <Card key={item.id} withBorder radius="lg" padding="md">
            <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
              <div className="min-w-0 wrap-anywhere">
                <Anchor component={Link} to={pathOfOffered(item, role)} fw={600}>
                  {onlyReads ? item.title : `${item.employee.fullName} · ${item.title}`}
                </Anchor>
                {item.project && (
                  <Text size="sm" c="dimmed">
                    {item.project}
                  </Text>
                )}
              </div>
              {(onlyReads || item.status !== "PENDING") && (
                <ActionIcon
                  variant="subtle"
                  color="gray"
                  onClick={() => remove(item.id, item.title)}
                  aria-label={tr("company.offered.delete", { title: item.title })}
                >
                  <Trash2 size={16} />
                </ActionIcon>
              )}
            </Group>
            {/* That it waits is why a manager sees it */}
            {(onlyReads || item.status !== "PENDING") && (
              <Badge color={COLORS[item.status]} variant="light" tt="none" mt="xs">
                {tr(`company.offered.states.${item.status}`)}
              </Badge>
            )}
          </Card>
        ))}
      </SimpleGrid>
      <LoadMore hasMore={hasMore} loading={loading} failed={failed} onLoadMore={loadMore} byHand />
      <Modal opened={starting} onClose={() => setStarting(false)} title={tr("company.offered.start")}>
        <StartForm first={first} onCancel={() => setStarting(false)} onOutdated={reload} />
      </Modal>
    </section>
  );
}

/** Starts one from a profile the company shares with the employee, or from an empty one. */
function StartForm({
  first,
  onCancel,
  onOutdated,
}: {
  first: ProfileDataSummary | undefined;
  onCancel: () => void;
  onOutdated: () => void;
}) {
  const { tr } = useProfileT();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [from, setFrom] = useState(first);

  const starting = useMutation({
    mutationFn: async () => {
      const content = from ? (await ProfileDataService.profileDataControllerFindOne(from.id)).content : {};
      return ProfileDraftsService.profileDraftsControllerCreate({
        ...(from && { basedOnId: from.id }),
        title: title.trim(),
        content: content as JsonResume,
      });
    },
    onSuccess: ({ id }) => navigate(offeredPath(id)),
    onError: (error) => {
      if (statusOf(error) === 409) onOutdated();
    },
  });
  // Until the new one opens
  const busy = starting.isPending || starting.isSuccess;
  const problem =
    starting.error && tr(statusOf(starting.error) === 409 ? "company.offered.tooMany" : "profiles.errorGeneric");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim() && !busy) starting.mutate();
      }}
    >
      <Stack gap="sm">
        <TextInput
          data-autofocus
          label={tr("profiles.titleLabel")}
          description={tr("company.offered.titleHint")}
          value={title}
          onChange={(event) => setTitle(event.currentTarget.value)}
          maxLength={titleSchema.maxLength}
        />
        {first && (
          <PagedSelect<ProfileDataSummary>
            label={tr("company.offered.from")}
            placeholder={tr("company.offered.blank")}
            nobody={tr("company.offered.blank")}
            value={from}
            onChange={(profile) => setFrom(profile ?? undefined)}
            labelOf={({ title }) => title}
            renderItem={({ title }) => title}
            keyOf={(search) => ["profiles", { search }]}
            fetchPage={(search, cursor, signal) =>
              ProfileDataService.profileDataControllerFindPage(undefined, cursor, search, undefined, undefined, undefined, undefined, undefined, signal)
            }
            notFound={tr("resumeEditor.noProfileMatch")}
          />
        )}
        {problem && <Alert color="yellow">{problem}</Alert>}
      </Stack>
      <Group justify="flex-end" mt="md" gap="xs">
        <Button variant="default" onClick={onCancel} disabled={busy}>
          {tr("profiles.cancel")}
        </Button>
        <Button type="submit" disabled={!title.trim()} loading={busy}>
          {tr("profiles.create")}
        </Button>
      </Group>
    </form>
  );
}
