import { useEffect, useRef, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ActionIcon,
  Alert,
  Avatar,
  Button,
  Card,
  Center,
  FileButton,
  Group,
  Loader,
  Menu,
  SimpleGrid,
  Stack,
  Text,
  Title,
  UnstyledButton,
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
  Share2,
  Trash2,
} from "lucide-react";
import { ProfileDataService } from "@repo/api-client";
import { usePageTitle } from "../features/page-title/use-page-title";
import { useSaveFile } from "../features/downloads/save-file-context";
import { profileLimitOf, statusOf } from "../features/profile-data/api";
import { useNameDialog, type ProfileNames } from "../features/profile-data/components/name-dialog";
import { ProfileHeading } from "../features/profile-data/components/profile-heading";
import { usePdfImport } from "../features/profile-data/components/pdf-import";
import { usePlanOffer } from "../features/plans/offer-context";
import { useResumeImport } from "../features/profile-data/components/resume-import";
import { LoadMore } from "../features/lists/load-more";
import { ArrangeControls } from "../features/profile-data/components/arrange-controls";
import { useArrangedProfiles } from "../features/profile-data/components/use-arranged-profiles";
import { useProfileT } from "../features/profile-data/i18n";
import { groupsOf } from "../features/profile-data/model/arrange";
import { freeTitle } from "../features/profile-data/model/names";
import { asksForPdfImport, withoutPdfImport } from "../features/profile-data/model/pdf-request";
import { profileTeaser, summaryOf } from "../features/profile-data/model/summary";
import { withCompactPhoto } from "../features/profile-data/model/image";
import { resumeFile, titleForImport } from "../features/profile-data/model/transfer";
import type { JsonResume, ProfileDataSummary } from "../features/profile-data/model/types";
import { SharedMark } from "../features/resume-links/components/shared-mark";
import { useResumeLinks } from "../features/resume-links/links-context";
import { useProfilePrint } from "../features/resumes/components/profile-print-dialog";

function ProfileCard({
  profile,
  onOpen,
  onPrint,
  onShare,
  onRename,
  onDuplicate,
  onExport,
  onDelete,
}: {
  profile: ProfileDataSummary;
  onOpen: () => void;
  onPrint: () => void;
  onShare: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onExport: () => void;
  onDelete: () => void;
}) {
  const { tr, locale } = useProfileT();
  const teaser = profileTeaser(profile);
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
          <ProfileHeading profile={profile} size="lg" />
        </button>
        <SharedMark profileId={profile.id} />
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
            <Menu.Item leftSection={<Share2 size={14} />} onClick={onShare}>
              {tr("share.action")}
            </Menu.Item>
            <Menu.Divider />
            <Menu.Item color="red" leftSection={<Trash2 size={14} />} onClick={onDelete}>
              {tr("profiles.delete")}
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </Group>

      <Text size="sm" mt="md" lineClamp={2} c={teaser ? undefined : "dimmed"} className="wrap-anywhere">
        {teaser ?? tr("profiles.noSummary")}
      </Text>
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

/** One way to make the first profile, in the panel of an empty list. */
function StartOption({
  icon,
  title,
  text,
  loading = false,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  loading?: boolean;
  onClick: () => void;
}) {
  return (
    <UnstyledButton
      onClick={onClick}
      disabled={loading}
      className="flex h-full items-start gap-3 rounded-xl border border-border p-4 text-left transition-colors hover:bg-muted"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {loading ? <Loader size={16} /> : icon}
      </span>
      <span className="min-w-0">
        <Text span display="block" fw={600}>
          {title}
        </Text>
        <Text span display="block" size="sm" c="dimmed">
          {text}
        </Text>
      </span>
    </UnstyledButton>
  );
}

export function ProfilesPage() {
  const { tr } = useProfileT();
  const { saveFile } = useSaveFile();
  usePageTitle(tr("workplace.profiles.title"));
  const navigate = useNavigate();
  const { ask: askNames, dialog: nameDialog } = useNameDialog();
  const importResume = useResumeImport();
  const { offerPlans } = usePlanOffer();
  const { list, arrangement, arrange, rearranged } = useArrangedProfiles();
  const print = useProfilePrint();
  const { share, latestLinks, reload: reloadLinks } = useResumeLinks();
  const profiles = list.items;
  // Only a failed first page replaces the list; a later one fails at its end.
  const failed = list.failed && profiles === undefined;

  const fail = () =>
    notifications.show({ color: "red", message: tr("profiles.errorGeneric") });

  /** A profile was not added: the account is at its limit, or it failed. */
  const failToAdd = (error: unknown) => {
    const limit = profileLimitOf(error);
    if (limit === undefined) return fail();
    offerPlans("PROFILES", tr("profiles.limitReached", { limit }));
  };

  const store = async ({ title, project }: ProfileNames, content: JsonResume) => {
    const created = await ProfileDataService.profileDataControllerCreate({
      title,
      project,
      content,
    });
    navigate(`/profiles/${created.id}`);
  };

  const create = async (names: ProfileNames, content: JsonResume = {}) => {
    try {
      await store(names, content);
    } catch (error) {
      failToAdd(error);
    }
  };

  /** The titles loaded so far: for a person, limited to a few profiles, all of them. */
  const titles = (profiles ?? []).map((profile) => profile.title);

  const pdf = usePdfImport({
    suggestedTitle: freeTitle(tr("profiles.defaultTitle"), titles),
    onCreate: (title, content) => store({ title, project: "" }, content),
  });

  // The site's "Fill in from your PDF" opens the dialog once, when it can open
  const [search, setSearch] = useSearchParams();
  const pdfRequested = asksForPdfImport(search);
  const pdfAction = pdf.action;
  const pdfRequestTaken = useRef(false);
  useEffect(() => {
    if (!pdfRequested || !pdfAction || pdfAction.loading || pdfRequestTaken.current) return;
    pdfRequestTaken.current = true;
    setSearch(withoutPdfImport, { replace: true });
    pdfAction.open();
  }, [pdfRequested, pdfAction, setSearch]);

  const onNew = async () => {
    const names = await askNames({
      heading: tr("profiles.newTitle"),
      confirm: tr("profiles.create"),
      title: freeTitle(tr("profiles.defaultTitle"), titles),
    });
    if (names) await create(names);
  };

  const onImport = async (file: File | null) => {
    if (!file) return;
    const imported = await importResume(file);
    if (!imported) return;
    const names = await askNames({
      heading: tr("profiles.importTitle"),
      confirm: tr("profiles.importConfirm"),
      title: titleForImport(file.name, tr("profiles.defaultTitle")),
      project: "",
    });
    if (!names) return;
    imported.showReport();
    await create(names, imported.content);
  };

  const onRename = async (profile: ProfileDataSummary) => {
    const names = await askNames({
      heading: tr("profiles.renameTitle"),
      confirm: tr("profiles.save"),
      title: profile.title,
      project: profile.project,
    });
    if (!names || (names.title === profile.title && names.project === profile.project)) return;
    try {
      const updated = await ProfileDataService.profileDataControllerUpdate(profile.id, names);
      list.update((items) => items.map((item) => (item.id === updated.id ? summaryOf(updated) : item)));
    } catch {
      fail();
    }
  };

  const onDuplicate = async (profile: ProfileDataSummary) => {
    const names = await askNames({
      heading: tr("profiles.duplicateTitle"),
      confirm: tr("profiles.create"),
      title: freeTitle(profile.title, titles),
      // A copy is usually made for another vacancy
      project: "",
    });
    if (!names) return;
    try {
      const copy = await ProfileDataService.profileDataControllerDuplicate(profile.id, names);
      list.update((items) => [summaryOf(copy), ...items]);
      notifications.show({ color: "green", message: tr("profiles.duplicated", { title: copy.title }) });
    } catch (error) {
      failToAdd(error);
    }
  };

  const onDelete = async (profile: ProfileDataSummary) => {
    const { items: links } = await latestLinks();
    modals.openConfirmModal({
      title: tr("profiles.deleteTitle"),
      children: (
        <Stack gap="sm">
          <Text size="sm">{tr("profiles.deleteText", { title: profile.title })}</Text>
          {links.some(({ profileDataId }) => profileDataId === profile.id) && (
            <Alert color="yellow">{tr("share.deleteProfile")}</Alert>
          )}
        </Stack>
      ),
      labels: { confirm: tr("profiles.delete"), cancel: tr("profiles.cancel") },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await ProfileDataService.profileDataControllerRemove(profile.id);
          list.update((items) => items.filter((item) => item.id !== profile.id));
          reloadLinks();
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
    try {
      const record = await ProfileDataService.profileDataControllerFindOne(profile.id);
      const { fileName, text } = resumeFile(
        record.title,
        await withCompactPhoto(record.content as JsonResume),
      );
      saveFile({ name: fileName, blob: new Blob([text], { type: "application/json" }) });
    } catch {
      fail();
    }
  };

  const card = (profile: ProfileDataSummary) => (
    <ProfileCard
      key={profile.id}
      profile={profile}
      onOpen={() => navigate(`/profiles/${profile.id}`)}
      onPrint={() => print.open(profile.id)}
      onShare={() => share({ profileId: profile.id })}
      onRename={() => void onRename(profile)}
      onDuplicate={() => void onDuplicate(profile)}
      onExport={() => void onExport(profile)}
      onDelete={() => void onDelete(profile)}
    />
  );
  const { group } = arrangement;

  return (
    <Stack gap="lg" maw={1100}>
      {nameDialog}
      {print.dialog}
      {pdf.dialog}
      <Group justify="space-between" align="flex-end" gap="md">
        <div>
          <Title order={2}>{tr("workplace.profiles.title")}</Title>
          <Text c="dimmed" mt={4}>
            {tr("workplace.profiles.description")}
          </Text>
        </div>
        {/* An empty list offers the same actions in its panel */}
        {profiles?.length !== 0 && (
          <Group gap="xs">
            {/* Stays while the server arranges the list anew */}
            {(profiles ? profiles.length > 1 : rearranged) && (
              <ArrangeControls value={arrangement} onChange={arrange} />
            )}
            {profiles && (
              <Button
                variant="default"
                leftSection={<Replace size={16} />}
                onClick={() => navigate("/profiles/replace")}
              >
                {tr("profileReplace.title")}
              </Button>
            )}
            {pdf.action && (
              <Button
                variant={pdf.action.ready ? "light" : "default"}
                color={pdf.action.ready ? "green" : undefined}
                leftSection={pdf.action.icon}
                loading={pdf.action.loading}
                onClick={pdf.action.open}
              >
                {pdf.action.label}
              </Button>
            )}
            <FileButton onChange={onImport} accept="application/json,.json">
              {(props) => (
                <Button {...props} variant="default" leftSection={<FileUp size={16} />}>
                  {tr("profiles.import")}
                </Button>
              )}
            </FileButton>
            <Button leftSection={<Plus size={16} />} onClick={onNew}>
              {tr("workplace.profiles.new")}
            </Button>
          </Group>
        )}
      </Group>

      {failed ? (
        <Alert color="red" title={tr("profiles.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={list.reload}>
            {tr("profiles.retry")}
          </Button>
        </Alert>
      ) : !profiles ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : profiles.length === 0 ? (
        <Card withBorder radius="lg" padding="xl">
          <Stack gap="lg">
            <Text ta="center" fw={500}>
              {tr("workplace.profiles.empty")}
            </Text>
            <SimpleGrid cols={{ base: 1, md: pdf.action ? 3 : 2 }} spacing="md">
              <StartOption
                icon={<Plus size={18} />}
                title={tr("profiles.start.blank.title")}
                text={tr("profiles.start.blank.text")}
                onClick={() => void onNew()}
              />
              <FileButton onChange={onImport} accept="application/json,.json">
                {(props) => (
                  <StartOption
                    {...props}
                    icon={<FileJson size={18} />}
                    title={tr("profiles.start.json.title")}
                    text={tr("profiles.start.json.text")}
                  />
                )}
              </FileButton>
              {pdf.action && (
                <StartOption
                  icon={pdf.action.icon}
                  // Also tells how a reading goes
                  title={pdf.action.label}
                  text={tr("profiles.start.pdf.text")}
                  loading={pdf.action.loading}
                  onClick={pdf.action.open}
                />
              )}
            </SimpleGrid>
          </Stack>
        </Card>
      ) : (
        <Stack gap="xl">
          {groupsOf(profiles, group).map(({ key, title, items, last }) => (
            <section key={key}>
              {group && (
                <Group gap="xs" mb="sm" wrap="nowrap" align="baseline">
                  <Title order={3} size="h4" className="min-w-0 wrap-anywhere">
                    {title || tr(`profiles.arrange.ungrouped.${group}`)}
                  </Title>
                  {/* The last group may go on with the next page */}
                  {!(last && list.hasMore) && <Text c="dimmed">{items.length}</Text>}
                </Group>
              )}
              <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
                {items.map(card)}
              </SimpleGrid>
            </section>
          ))}
        </Stack>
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
