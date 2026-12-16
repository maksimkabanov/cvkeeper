import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ActionIcon,
  Alert,
  Button,
  Card,
  Center,
  Checkbox,
  Group,
  Loader,
  Menu,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { Copy, FileOutput, ListChecks, MoreHorizontal, Pencil, Plus, Replace, Trash2 } from "lucide-react";
import { ResumesService } from "@repo/api-client";
import { usePageTitle } from "../features/page-title/use-page-title";
import { useInfiniteList, type FetchPage } from "../features/lists/infinite-list";
import { LoadMore } from "../features/lists/load-more";
import { personalOrgId } from "../features/profile-data/api";
import { useProfileT } from "../features/profile-data/i18n";
import {
  profileIdsOf,
  type ReplaceResume,
  type ReplaceRouteState,
} from "../features/profile-data/model/replace";
import { replaceProfilesSchema } from "../features/profile-data/model/schema";
import { templateCatalog } from "../features/resumes/api";
import {
  resumeSummaryOf,
  templateText,
  type CatalogTemplate,
  type ResumeSummary,
} from "../features/resumes/model/settings";

/** Profiles one replacement takes. */
const MAX_PROFILES = replaceProfilesSchema.maxItems ?? Infinity;

function ResumeCard({
  resume,
  template,
  selection,
  onOpen,
  onDuplicate,
  onDelete,
}: {
  resume: ResumeSummary;
  template: CatalogTemplate | undefined;
  /** Set while resumes are being chosen: the card is then a checkbox. */
  selection: { checked: boolean; disabled: boolean; onToggle: () => void } | undefined;
  onOpen: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { tr, locale } = useProfileT();
  const accent =
    resume.accentColor ?? template?.settings.accentColor ?? "#9ca3af";
  const updated = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(resume.updatedAt));

  const about = (
    <div className="min-w-0">
      <Text fw={600} size="lg" truncate>
        {resume.title}
      </Text>
      <Text size="sm" c="dimmed" truncate>
        {template ? templateText(template, locale).name : tr("resumes.unknownTemplate")}
        {resume.profileDataTitle ? ` · ${resume.profileDataTitle}` : ""}
      </Text>
      <Text size="xs" c="dimmed" mt="xs">
        {tr("resumes.updated", { date: updated })}
      </Text>
    </div>
  );

  if (selection) {
    return (
      <Card
        component="label"
        withBorder
        radius="lg"
        padding={0}
        className={`overflow-hidden ${selection.disabled ? "opacity-60" : "cursor-pointer"}`}
      >
        <div className="h-1.5" style={{ background: accent }} />
        <div className="flex items-start gap-3 p-5">
          <div className="flex size-11 shrink-0 items-center justify-center">
            <Checkbox
              aria-label={resume.title}
              checked={selection.checked}
              disabled={selection.disabled}
              onChange={selection.onToggle}
            />
          </div>
          {about}
        </div>
      </Card>
    );
  }

  return (
    <Card withBorder radius="lg" padding={0} className="overflow-hidden transition-shadow hover:shadow-md">
      <div className="h-1.5" style={{ background: accent }} />
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm" p="lg">
        <button
          type="button"
          onClick={onOpen}
          className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
        >
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <FileOutput className="size-5" />
          </div>
          {about}
        </button>
        <Menu position="bottom-end" withinPortal shadow="md">
          <Menu.Target>
            <ActionIcon variant="subtle" color="gray" aria-label={tr("resumes.actions")}>
              <MoreHorizontal size={18} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item leftSection={<Pencil size={14} />} onClick={onOpen}>
              {tr("resumes.open")}
            </Menu.Item>
            <Menu.Item leftSection={<Copy size={14} />} onClick={onDuplicate}>
              {tr("resumes.duplicate")}
            </Menu.Item>
            <Menu.Divider />
            <Menu.Item color="red" leftSection={<Trash2 size={14} />} onClick={onDelete}>
              {tr("resumes.delete")}
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </Group>
    </Card>
  );
}

export function ResumesPage() {
  const { tr } = useProfileT();
  usePageTitle(tr("workplace.resumes.title"));
  const navigate = useNavigate();
  const [orgId, setOrgId] = useState<string>();
  const [templates, setTemplates] = useState<CatalogTemplate[]>([]);
  /** The resumes chosen for find and replace; undefined outside of choosing. */
  const [selected, setSelected] = useState<ReadonlyMap<string, ReplaceResume>>();
  const [setupFailed, setSetupFailed] = useState(false);

  const setUp = useCallback(() => {
    setSetupFailed(false);
    Promise.all([personalOrgId(), templateCatalog()]).then(
      ([id, catalog]) => {
        setTemplates(catalog);
        setOrgId(id);
      },
      () => setSetupFailed(true),
    );
  }, []);

  useEffect(setUp, [setUp]);

  const fetchPage = useMemo<FetchPage<ResumeSummary> | undefined>(
    () =>
      orgId ? (cursor) => ResumesService.resumesControllerFindPage(orgId, undefined, cursor) : undefined,
    [orgId],
  );
  const list = useInfiniteList(fetchPage);
  const resumes = list.items;
  // Only a failed first page replaces the list; a later one fails at its end.
  const failed = setupFailed || (list.failed && resumes === undefined);
  const retry = orgId ? list.reload : setUp;

  const fail = () =>
    notifications.show({ color: "red", message: tr("resumes.errorGeneric") });

  const onDuplicate = async (resume: ResumeSummary) => {
    if (!orgId) return;
    try {
      const copy = await ResumesService.resumesControllerDuplicate(resume.id, orgId);
      list.update((items) => [resumeSummaryOf(copy, resume.profileDataTitle), ...items]);
      notifications.show({ color: "green", message: tr("resumes.duplicated", { title: copy.title }) });
    } catch {
      fail();
    }
  };

  const onDelete = (resume: ResumeSummary) => {
    if (!orgId) return;
    modals.openConfirmModal({
      title: tr("resumes.deleteTitle"),
      children: <Text size="sm">{tr("resumes.deleteText", { title: resume.title })}</Text>,
      labels: { confirm: tr("resumes.delete"), cancel: tr("resumes.cancel") },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await ResumesService.resumesControllerRemove(resume.id, orgId);
          list.update((items) => items.filter((item) => item.id !== resume.id));
        } catch {
          fail();
        }
      },
    });
  };

  const selectedProfiles = new Set(profileIdsOf(selected?.values() ?? []));

  const toggle = (resume: ResumeSummary) =>
    setSelected((current) => {
      const next = new Map(current);
      if (!next.delete(resume.id)) next.set(resume.id, resume);
      return next;
    });

  const selectionOf = (resume: ResumeSummary) =>
    selected && {
      checked: selected.has(resume.id),
      // A resume of a profile that is in already adds nothing to the limit.
      disabled:
        !selected.has(resume.id) &&
        !selectedProfiles.has(resume.profileDataId) &&
        selectedProfiles.size >= MAX_PROFILES,
      onToggle: () => toggle(resume),
    };

  const onReplace = () => {
    if (!selected?.size) return navigate("/profiles/replace");
    const state: ReplaceRouteState = { resumeIds: [...selected.keys()] };
    navigate("/resumes/replace", { state });
  };

  const templateById = new Map(templates.map((template) => [template.id, template]));

  return (
    <Stack gap="lg" maw={1100}>
      <Group justify="space-between" align="flex-end" gap="md">
        <div>
          <Title order={2}>{tr("workplace.resumes.title")}</Title>
          <Text c="dimmed" mt={4}>
            {tr("workplace.resumes.description")}
          </Text>
        </div>
        <Group gap="xs">
          {selected ? (
            <Button variant="default" onClick={() => setSelected(undefined)}>
              {tr("resumes.cancel")}
            </Button>
          ) : (
            resumes &&
            resumes.length > 0 && (
              <Button
                variant="default"
                leftSection={<ListChecks size={16} />}
                onClick={() => setSelected(new Map())}
              >
                {tr("profileReplace.select")}
              </Button>
            )
          )}
          <Button variant="default" leftSection={<Replace size={16} />} onClick={onReplace}>
            {selected?.size
              ? tr("profileReplace.openChosen", { count: selected.size })
              : tr("profileReplace.openAll")}
          </Button>
          <Button leftSection={<Plus size={16} />} onClick={() => navigate("/resumes/new")}>
            {tr("workplace.resumes.new")}
          </Button>
        </Group>
      </Group>

      {failed ? (
        <Alert color="red" title={tr("resumes.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={retry}>
            {tr("resumes.retry")}
          </Button>
        </Alert>
      ) : !resumes ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : resumes.length === 0 ? (
        <Card withBorder radius="lg" padding="xl">
          <Stack align="center" gap="sm" py="lg">
            <FileOutput className="size-10 text-muted-foreground" />
            <Text c="dimmed" ta="center" maw={420}>
              {tr("workplace.resumes.empty")}
            </Text>
          </Stack>
        </Card>
      ) : (
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          {resumes.map((resume) => (
            <ResumeCard
              key={resume.id}
              resume={resume}
              template={templateById.get(resume.templateId)}
              selection={selectionOf(resume)}
              onOpen={() => navigate(`/resumes/${resume.id}`)}
              onDuplicate={() => void onDuplicate(resume)}
              onDelete={() => onDelete(resume)}
            />
          ))}
        </SimpleGrid>
      )}
      {resumes && resumes.length > 0 && (
        <LoadMore
          hasMore={list.hasMore}
          loading={list.loading}
          failed={list.failed}
          onLoadMore={list.loadMore}
        />
      )}
    </Stack>
  );
}
