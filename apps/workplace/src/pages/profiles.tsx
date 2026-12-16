import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ActionIcon,
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Center,
  FileButton,
  Group,
  Loader,
  Menu,
  Modal,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import {
  Copy,
  Download,
  FileJson,
  FileUp,
  MoreHorizontal,
  Pencil,
  Plus,
  Printer,
  Replace,
  Trash2,
} from "lucide-react";
import { ProfileDataService } from "@repo/api-client";
import { downloadText, personalOrgId, profileLimitOf, statusOf } from "../features/profile-data/api";
import { useResumeImport } from "../features/profile-data/components/resume-import";
import { useInfiniteList, type FetchPage } from "../features/lists/infinite-list";
import { LoadMore } from "../features/lists/load-more";
import { LIST_SECTIONS } from "../features/profile-data/components/sections";
import { useProfileT } from "../features/profile-data/i18n";
import { titleSchema } from "../features/profile-data/model/schema";
import { summaryOf } from "../features/profile-data/model/summary";
import { resumeFile } from "../features/profile-data/model/transfer";
import type { JsonResume, ProfileDataSummary } from "../features/profile-data/model/types";
import { PrintDialog, type PrintSource } from "../features/resumes/components/print-dialog";

type TitleRequest = {
  heading: string;
  initial: string;
  confirm: string;
  resolve: (title: string | null) => void;
};

/** Asks for a title in a dialog; resolves to `null` when cancelled. */
function useTitlePrompt() {
  const [request, setRequest] = useState<TitleRequest>();

  const ask = useCallback(
    (heading: string, initial: string, confirm: string) =>
      new Promise<string | null>((resolve) =>
        setRequest({ heading, initial, confirm, resolve }),
      ),
    [],
  );

  const settle = (title: string | null) => {
    request?.resolve(title);
    setRequest(undefined);
  };

  const dialog = (
    <Modal opened={request !== undefined} onClose={() => settle(null)} title={request?.heading}>
      {request && <TitleForm request={request} onSettle={settle} />}
    </Modal>
  );

  return { ask, dialog };
}

function TitleForm({
  request,
  onSettle,
}: {
  request: TitleRequest;
  onSettle: (title: string | null) => void;
}) {
  const { tr } = useProfileT();
  const [value, setValue] = useState(request.initial);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (value.trim()) onSettle(value.trim());
      }}
    >
      <TextInput
        data-autofocus
        label={tr("profiles.titleLabel")}
        value={value}
        onChange={(event) => setValue(event.currentTarget.value)}
        maxLength={titleSchema.maxLength}
      />
      <Group justify="flex-end" mt="md" gap="xs">
        <Button variant="default" onClick={() => onSettle(null)}>
          {tr("profiles.cancel")}
        </Button>
        <Button type="submit" disabled={!value.trim()}>
          {request.confirm}
        </Button>
      </Group>
    </form>
  );
}

function ProfileCard({
  profile,
  onOpen,
  onPrint,
  onRename,
  onDuplicate,
  onExport,
  onDelete,
}: {
  profile: ProfileDataSummary;
  onOpen: () => void;
  onPrint: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onExport: () => void;
  onDelete: () => void;
}) {
  const { tr, locale } = useProfileT();
  const who = [profile.name, profile.label].filter(Boolean).join(" — ");
  const filled = LIST_SECTIONS.map((section) => ({
    id: section.id,
    count: profile.sectionCounts[section.id as keyof typeof profile.sectionCounts] ?? 0,
  })).filter((section) => section.count > 0);
  const updated = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(profile.updatedAt));

  return (
    <Card withBorder radius="lg" padding="lg" className="transition-shadow hover:shadow-md">
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
        <button
          type="button"
          onClick={onOpen}
          className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
        >
          {profile.imageUrl ? (
            <Avatar src={profile.imageUrl} size={44} radius="md" className="shrink-0" />
          ) : (
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileJson className="size-5" />
            </div>
          )}
          <div className="min-w-0">
            <Text fw={600} size="lg" truncate>
              {profile.title}
            </Text>
            <Text size="sm" c="dimmed" truncate>
              {who || tr("profiles.noName")}
            </Text>
          </div>
        </button>
        <Menu position="bottom-end" withinPortal shadow="md">
          <Menu.Target>
            <ActionIcon variant="subtle" color="gray" aria-label={tr("profiles.actions")}>
              <MoreHorizontal size={18} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item leftSection={<Pencil size={14} />} onClick={onRename}>
              {tr("profiles.rename")}
            </Menu.Item>
            <Menu.Item leftSection={<Copy size={14} />} onClick={onDuplicate}>
              {tr("profiles.duplicate")}
            </Menu.Item>
            <Menu.Item leftSection={<Download size={14} />} onClick={onExport}>
              {tr("profiles.export")}
            </Menu.Item>
            <Menu.Divider />
            <Menu.Item color="red" leftSection={<Trash2 size={14} />} onClick={onDelete}>
              {tr("profiles.delete")}
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </Group>

      <Group gap={6} mt="md">
        {filled.length === 0 ? (
          <Text size="xs" c="dimmed">
            {tr("profiles.emptyProfile")}
          </Text>
        ) : (
          filled.map((section) => (
            <Badge key={section.id} variant="light" color="gray" radius="sm" tt="none">
              {tr(`profileEditor.sections.${section.id}.title`)} · {section.count}
            </Badge>
          ))
        )}
      </Group>
      <Group justify="space-between" gap="sm" mt="auto" pt="sm">
        <Text size="xs" c="dimmed">
          {tr("profiles.updated", { date: updated })}
        </Text>
        <Button size="xs" variant="default" leftSection={<Printer size={14} />} onClick={onPrint}>
          {tr("print.open")}
        </Button>
      </Group>
    </Card>
  );
}

/**
 * The profile in `?print=<id>`, loaded whole: the list has no documents. In
 * the address, so "back" closes the print dialog and a reload keeps it.
 */
function usePrintedProfile(orgId: string | undefined) {
  const { tr } = useProfileT();
  const [searchParams, setSearchParams] = useSearchParams();
  const id = searchParams.get("print");
  const [loaded, setLoaded] = useState<{ id: string; source: PrintSource }>();
  const [failed, setFailed] = useState(false);

  const open = (profileId: string) => setSearchParams({ print: profileId });
  const close = useCallback(() => setSearchParams({}, { replace: true }), [setSearchParams]);

  useEffect(() => {
    if (!id || !orgId) return;
    let current = true;
    setLoaded(undefined);
    ProfileDataService.profileDataControllerFindOne(id, orgId).then(
      ({ title, content }) => current && setLoaded({ id, source: { title, content } }),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [id, orgId]);

  useEffect(() => {
    if (!failed) return;
    setFailed(false);
    notifications.show({ color: "red", message: tr("resumeEditor.profileFailed") });
    close();
  }, [failed, tr, close]);

  return { opened: id !== null, source: loaded?.id === id ? loaded?.source : undefined, open, close };
}

export function ProfilesPage() {
  const { tr } = useProfileT();
  const navigate = useNavigate();
  const { ask: askTitle, dialog: titleDialog } = useTitlePrompt();
  const importResume = useResumeImport();
  const [orgId, setOrgId] = useState<string>();
  const [orgFailed, setOrgFailed] = useState(false);

  const findOrg = useCallback(() => {
    setOrgFailed(false);
    personalOrgId().then(setOrgId, () => setOrgFailed(true));
  }, []);

  useEffect(findOrg, [findOrg]);

  const fetchPage = useMemo<FetchPage<ProfileDataSummary> | undefined>(
    () =>
      orgId
        ? (cursor) => ProfileDataService.profileDataControllerFindPage(orgId, undefined, cursor)
        : undefined,
    [orgId],
  );
  const list = useInfiniteList(fetchPage);
  const printed = usePrintedProfile(orgId);
  const profiles = list.items;
  // Only a failed first page replaces the list; a later one fails at its end.
  const failed = orgFailed || (list.failed && profiles === undefined);
  const retry = orgId ? list.reload : findOrg;

  const fail = () =>
    notifications.show({ color: "red", message: tr("profiles.errorGeneric") });

  /** A profile was not added: the account is at its limit, or it failed. */
  const failToAdd = (error: unknown) => {
    const limit = profileLimitOf(error);
    if (limit === undefined) return fail();
    notifications.show({ color: "yellow", message: tr("profiles.limitReached", { limit }) });
  };

  const create = async (title: string, content: JsonResume = {}) => {
    if (!orgId) return;
    try {
      const created = await ProfileDataService.profileDataControllerCreate(orgId, {
        title,
        content,
      });
      navigate(`/profiles/${created.id}`);
    } catch (error) {
      failToAdd(error);
    }
  };

  const onNew = async () => {
    const title = await askTitle(tr("profiles.newTitle"), "", tr("profiles.create"));
    if (title) await create(title);
  };

  const onImport = async (file: File | null) => {
    if (!file) return;
    const imported = await importResume(file);
    if (imported) await create(imported.title, imported.content);
  };

  const onRename = async (profile: ProfileDataSummary) => {
    if (!orgId) return;
    const title = await askTitle(tr("profiles.renameTitle"), profile.title, tr("profiles.save"));
    if (!title || title === profile.title) return;
    try {
      const updated = await ProfileDataService.profileDataControllerUpdate(profile.id, orgId, {
        title,
      });
      list.update((items) => items.map((item) => (item.id === updated.id ? summaryOf(updated) : item)));
    } catch {
      fail();
    }
  };

  const onDuplicate = async (profile: ProfileDataSummary) => {
    if (!orgId) return;
    try {
      const copy = await ProfileDataService.profileDataControllerDuplicate(profile.id, orgId);
      list.update((items) => [summaryOf(copy), ...items]);
      notifications.show({ color: "green", message: tr("profiles.duplicated", { title: copy.title }) });
    } catch (error) {
      failToAdd(error);
    }
  };

  const onDelete = (profile: ProfileDataSummary) => {
    if (!orgId) return;
    modals.openConfirmModal({
      title: tr("profiles.deleteTitle"),
      children: (
        <Text size="sm">{tr("profiles.deleteText", { title: profile.title })}</Text>
      ),
      labels: { confirm: tr("profiles.delete"), cancel: tr("profiles.cancel") },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await ProfileDataService.profileDataControllerRemove(profile.id, orgId);
          list.update((items) => items.filter((item) => item.id !== profile.id));
        } catch (error) {
          if (statusOf(error) === 409) {
            // The menu has no resumes, so the message leads to them.
            notifications.show({
              color: "yellow",
              autoClose: false,
              message: (
                <Stack gap="xs" align="flex-start">
                  {tr("profiles.inUse")}
                  <Button
                    size="xs"
                    variant="light"
                    color="yellow"
                    onClick={() => {
                      notifications.clean();
                      navigate("/resumes");
                    }}
                  >
                    {tr("profiles.toResumes")}
                  </Button>
                </Stack>
              ),
            });
          } else {
            fail();
          }
        }
      },
    });
  };

  /** The list has no documents: the whole record is loaded to export it. */
  const onExport = async (profile: ProfileDataSummary) => {
    if (!orgId) return;
    try {
      const record = await ProfileDataService.profileDataControllerFindOne(profile.id, orgId);
      const { fileName, text } = resumeFile(record.title, record.content);
      downloadText(fileName, text);
    } catch {
      fail();
    }
  };

  return (
    <Stack gap="lg" maw={1100}>
      {titleDialog}
      <PrintDialog opened={printed.opened} source={printed.source} onClose={printed.close} />
      <Group justify="space-between" align="flex-end" gap="md">
        <div>
          <Title order={2}>{tr("workplace.profiles.title")}</Title>
          <Text c="dimmed" mt={4}>
            {tr("workplace.profiles.description")}
          </Text>
        </div>
        <Group gap="xs">
          {profiles && profiles.length > 0 && (
            <Button
              variant="default"
              leftSection={<Replace size={16} />}
              onClick={() => navigate("/profiles/replace")}
            >
              {tr("profileReplace.title")}
            </Button>
          )}
          <FileButton onChange={onImport} accept="application/json,.json">
            {(props) => (
              <Button {...props} variant="default" leftSection={<FileUp size={16} />} disabled={!orgId}>
                {tr("profiles.import")}
              </Button>
            )}
          </FileButton>
          <Button leftSection={<Plus size={16} />} onClick={onNew} disabled={!orgId}>
            {tr("workplace.profiles.new")}
          </Button>
        </Group>
      </Group>

      {failed ? (
        <Alert color="red" title={tr("profiles.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={retry}>
            {tr("profiles.retry")}
          </Button>
        </Alert>
      ) : !profiles ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : profiles.length === 0 ? (
        <Card withBorder radius="lg" padding="xl">
          <Stack align="center" gap="sm" py="lg">
            <FileJson className="size-10 text-muted-foreground" />
            <Text c="dimmed" ta="center" maw={420}>
              {tr("workplace.profiles.empty")}
            </Text>
          </Stack>
        </Card>
      ) : (
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          {profiles.map((profile) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              onOpen={() => navigate(`/profiles/${profile.id}`)}
              onPrint={() => printed.open(profile.id)}
              onRename={() => void onRename(profile)}
              onDuplicate={() => void onDuplicate(profile)}
              onExport={() => void onExport(profile)}
              onDelete={() => onDelete(profile)}
            />
          ))}
        </SimpleGrid>
      )}
      {profiles && profiles.length > 0 && (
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
