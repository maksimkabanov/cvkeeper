import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Center,
  FileButton,
  Group,
  Indicator,
  List,
  Loader,
  Menu,
  NavLink,
  Paper,
  SegmentedControl,
  Select,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { useHotkeys } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CopyPlus,
  Download,
  FileUp,
  MoreHorizontal,
  Printer,
  RotateCcw,
  Save,
} from "lucide-react";
import { ProfileDataService } from "@repo/api-client";
import { SectionErrorBoundary } from "../features/error-reports/section-error-boundary";
import { PageEditor, type PageEditorHandle } from "../features/page-editor/components/page-editor";
import { usePageTitle } from "../features/page-title/use-page-title";
import {
  downloadText,
  profileLimitOf,
  statusOf,
  validationMessages,
} from "../features/profile-data/api";
import { useNameDialog } from "../features/profile-data/components/name-dialog";
import { SaveConflictDialog } from "../features/profile-data/components/save-conflict-dialog";
import { usePlanOffer } from "../features/plans/offer-context";
import { useResumeImport } from "../features/profile-data/components/resume-import";
import { ResumeFormProvider } from "../features/profile-data/components/resume-form";
import {
  SECTION_ICONS,
  SECTION_IDS,
  SectionForm,
  type SectionId,
} from "../features/profile-data/components/sections";
import { useProfileT } from "../features/profile-data/i18n";
import { cleanResume, sameJson, setAt } from "../features/profile-data/model/document";
import {
  linkProjects,
  sectionItemCount,
  sectionOfIssue,
} from "../features/profile-data/model/employer-projects";
import { freeTitle } from "../features/profile-data/model/names";
import { projectSchema, titleSchema } from "../features/profile-data/model/schema";
import { withCompactPhoto } from "../features/profile-data/model/image";
import { resumeFile } from "../features/profile-data/model/transfer";
import type { JsonResume, Path, ProfileData } from "../features/profile-data/model/types";
import { validateResume } from "../features/profile-data/model/validate";
import { PrintDialog } from "../features/resumes/components/print-dialog";
import { useUnsavedChanges } from "../features/unsaved/use-unsaved-changes";

/** What would be saved: compared with the last save to tell unsaved changes. */
const snapshot = (title: string, project: string, content: JsonResume) =>
  JSON.stringify({ title: title.trim(), project: project.trim(), content: cleanResume(content) });

const isSection = (value: string | null): value is SectionId =>
  value !== null && (SECTION_IDS as string[]).includes(value);

/** Another profile is another page: nothing of the last one stays in the form. */
export function ProfileEditorPage() {
  const { id = "" } = useParams();
  return <ProfileEditor key={id} id={id} />;
}

function ProfileEditor({ id }: { id: string }) {
  const { tr } = useProfileT();
  const navigate = useNavigate();
  const importResume = useResumeImport();
  const { offerPlans } = usePlanOffer();
  const { ask: askNames, dialog: nameDialog } = useNameDialog();
  const [searchParams, setSearchParams] = useSearchParams();
  const section: SectionId = isSection(searchParams.get("section"))
    ? (searchParams.get("section") as SectionId)
    : "basics";
  /** The page shows the resume itself in place of the form. */
  const onPage = searchParams.get("view") === "page";
  const pageEditor = useRef<PageEditorHandle>(null);

  const [profile, setProfile] = useState<ProfileData>();
  const [loadError, setLoadError] = useState<"notFound" | "failed">();
  const [title, setTitle] = useState("");
  usePageTitle(title);
  const [project, setProject] = useState("");
  const [content, setContent] = useState<JsonResume>({});
  const [saved, setSaved] = useState("");
  const [saving, setSaving] = useState(false);
  /** The dialog of "save as new" is open: the shortcut must not save over this profile. */
  const [savingAsNew, setSavingAsNew] = useState(false);
  /** The stored record a refused save did not know about, while the user decides. */
  const [conflict, setConflict] = useState<ProfileData>();
  /** Open JSON editors with text not put into `content` yet. */
  const [jsonDrafts, setJsonDrafts] = useState(0);
  /** Changes when `content` is replaced as a whole, to start the form over. */
  const [formVersion, setFormVersion] = useState(0);
  const [serverErrors, setServerErrors] = useState<string[]>([]);

  const accept = useCallback((record: ProfileData) => {
    // Records saved before projects were linked get their links here
    const recordContent = linkProjects(record.content as JsonResume).content;
    setProfile(record);
    setTitle(record.title);
    setProject(record.project);
    setContent(recordContent);
    setSaved(snapshot(record.title, record.project, recordContent));
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const record = await ProfileDataService.profileDataControllerFindOne(id);
        if (cancelled) return;
        accept(record);
      } catch (error) {
        if (!cancelled) setLoadError(statusOf(error) === 404 ? "notFound" : "failed");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, accept]);

  const change = useCallback((path: Path, value: unknown) => {
    setContent((current) => setAt(current, path, value));
  }, []);

  const update = useCallback((edit: (content: JsonResume) => JsonResume) => {
    setContent((current) => edit(current));
  }, []);

  const trackJsonDraft = useCallback(() => {
    setJsonDrafts((count) => count + 1);
    return () => setJsonDrafts((count) => count - 1);
  }, []);

  // The print dialog is part of the address, so "back" closes it instead of
  // leaving the page with unsaved changes.
  const printOpened = searchParams.has("print");
  const openPrint = () => {
    const next = new URLSearchParams(searchParams);
    next.set("print", "");
    setSearchParams(next);
  };
  const closePrint = () => {
    const next = new URLSearchParams(searchParams);
    next.delete("print");
    setSearchParams(next, { replace: true });
  };
  /** What is on the screen, saved or not. */
  const printSource = useMemo(
    () => (printOpened ? { title: title.trim(), content: cleanResume(content) } : undefined),
    [printOpened, title, content],
  );

  const issues = useMemo(() => validateResume(content), [content]);
  const titleTooLong = title.length > (titleSchema.maxLength ?? Infinity);
  const titleMissing = title.trim() === "";
  const jsonDirty = jsonDrafts > 0;
  const dirty = profile !== undefined && (jsonDirty || snapshot(title, project, content) !== saved);
  const canStore = !jsonDirty && issues.length === 0 && !saving && !savingAsNew && !conflict;
  const canSave = dirty && canStore && !titleMissing && !titleTooLong;

  useUnsavedChanges(dirty);

  /** Saves the form over the version `updatedAt`; a newer stored one opens the conflict dialog. */
  const store = async (updatedAt: string) => {
    if (!profile) return;
    const sent = { title: title.trim(), project: project.trim(), content: cleanResume(content) };
    const done = (record: ProfileData) => {
      setProfile(record);
      setSaved(snapshot(sent.title, sent.project, sent.content));
      // What was typed while the request ran stays, as an unsaved change
      setTitle((current) => (current === title ? sent.title : current));
      setProject((current) => (current === project ? sent.project : current));
      setContent((current) => (current === content ? sent.content : current));
      notifications.show({ color: "green", message: tr("profileEditor.saved") });
    };
    setSaving(true);
    setServerErrors([]);
    try {
      done(await ProfileDataService.profileDataControllerUpdate(profile.id, { ...sent, updatedAt }));
    } catch (error) {
      const stored =
        statusOf(error) === 409
          ? await ProfileDataService.profileDataControllerFindOne(profile.id).catch(() => undefined)
          : undefined;
      // The stored text may be this very one: an earlier save whose answer got lost
      if (
        stored &&
        sameJson({ title: stored.title, project: stored.project, content: stored.content }, sent)
      ) {
        return done(stored);
      }
      if (stored) return setConflict(stored);
      const messages = validationMessages(error);
      setServerErrors(messages);
      if (messages.length === 0) {
        notifications.show({ color: "red", message: tr("profileEditor.saveFailed") });
      }
    } finally {
      setSaving(false);
    }
  };

  const save = async () => {
    if (canSave && profile) await store(profile.updatedAt);
  };

  /** Saves the form as another profile and opens it; the stored version of this one stays as it was. */
  const saveAsNew = async () => {
    if (!canStore || !profile) return;
    let createdId: string | undefined;
    setSavingAsNew(true);
    await askNames({
      heading: tr("profileEditor.saveAsNew"),
      confirm: tr("profiles.create"),
      title: freeTitle(title.trim() || profile.title, [profile.title]),
      project: project.trim(),
      submit: async (names) => {
        try {
          const created = await ProfileDataService.profileDataControllerCreate({
            ...names,
            content: cleanResume(content),
          });
          createdId = created.id;
          return undefined;
        } catch (error) {
          const limit = profileLimitOf(error);
          if (limit !== undefined) {
            const reason = tr("profileEditor.saveAsNewLimit", { limit });
            offerPlans("PROFILES", reason);
            return reason;
          }
          return validationMessages(error).join("\n") || tr("profileEditor.saveFailed");
        }
      },
    });
    if (createdId === undefined) return setSavingAsNew(false);
    // Nothing is lost by leaving: the changes are in the new profile
    flushSync(() => setSaved(snapshot(title, project, content)));
    notifications.show({ color: "green", message: tr("profileEditor.savedAsNew") });
    navigate({ pathname: `/profiles/${createdId}`, search: searchParams.toString() });
  };

  const loadStored = () => {
    if (!conflict) return;
    accept(conflict);
    setFormVersion((version) => version + 1);
    setConflict(undefined);
  };

  const overwriteStored = () => {
    if (!conflict) return;
    setConflict(undefined);
    // The version the dialog showed: one saved after it is a conflict again
    void store(conflict.updatedAt);
  };

  useHotkeys([["mod+S", () => void save()]], []);

  const discard = () =>
    modals.openConfirmModal({
      title: tr("profileEditor.unsavedTitle"),
      children: <Text size="sm">{tr("profileEditor.unsavedText")}</Text>,
      labels: { confirm: tr("profileEditor.discard"), cancel: tr("profiles.cancel") },
      confirmProps: { color: "red" },
      onConfirm: () => {
        if (profile) accept(profile);
        setFormVersion((version) => version + 1);
        setServerErrors([]);
      },
    });

  const onImport = async (file: File | null) => {
    if (!file) return;
    const imported = await importResume(file);
    if (!imported) return;
    imported.showReport();
    modals.openConfirmModal({
      title: tr("profileEditor.import.replaceTitle"),
      children: <Text size="sm">{tr("profileEditor.import.replaceText")}</Text>,
      labels: { confirm: tr("profileEditor.import.replace"), cancel: tr("profiles.cancel") },
      onConfirm: () => {
        setContent(imported.content);
        setFormVersion((version) => version + 1);
      },
    });
  };

  const onExport = async () => {
    const { fileName, text } = resumeFile(title || profile?.title || "", await withCompactPhoto(content));
    downloadText(fileName, text);
  };

  const show = (view: "form" | "page", next: SectionId) => {
    setSearchParams(
      { ...(view === "page" && { view }), ...(next !== "basics" && { section: next }) },
      { replace: true },
    );
  };

  /** Goes on with `open`, which drops the open JSON editors, after asking about their text. */
  const leaveJson = (open: () => void) => {
    if (!jsonDirty) return open();
    modals.openConfirmModal({
      title: tr("profileEditor.json.leaveTitle"),
      children: <Text size="sm">{tr("profileEditor.json.leaveText")}</Text>,
      labels: { confirm: tr("profileEditor.json.leave"), cancel: tr("profileEditor.json.stay") },
      confirmProps: { color: "red" },
      onConfirm: open,
    });
  };

  const openForm = (next: SectionId) =>
    leaveJson(() => {
      show("form", next);
      // The new section starts at its top, not where the last one was scrolled to
      window.scrollTo({ top: 0 });
    });

  const selectSection = (next: SectionId) => {
    if (!onPage) {
      if (next !== section) openForm(next);
    } else if (pageEditor.current?.showSection(next)) {
      show("page", next);
    } else {
      // Nothing of it on the page to click: the form adds the first entry
      openForm(next);
    }
  };

  if (loadError) {
    return (
      <Alert
        color={loadError === "notFound" ? "yellow" : "red"}
        title={tr(`profileEditor.${loadError}`)}
        maw={600}
      >
        <Button size="xs" variant="light" onClick={() => navigate("/profiles")}>
          {tr("profileEditor.back")}
        </Button>
      </Alert>
    );
  }

  if (!profile) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }

  const sectionCount = (sectionId: SectionId) => {
    if (sectionId === "basics") return undefined;
    return sectionItemCount(content, sectionId) || undefined;
  };
  const sectionHasIssues = (sectionId: SectionId) =>
    issues.some((issue) => sectionOfIssue(content, issue.path) === sectionId);

  const position = SECTION_IDS.indexOf(section);
  const previous = SECTION_IDS[position - 1];
  const next = SECTION_IDS[position + 1];
  const sectionTitle = (sectionId: SectionId) =>
    tr(`profileEditor.sections.${sectionId}.title`);
  const sectionNext = next ? tr("profileEditor.sectionNav.next", { section: sectionTitle(next) }) : "";
  const sectionOptions = SECTION_IDS.map((sectionId) => ({
    value: sectionId,
    label: sectionTitle(sectionId),
  }));
  const CurrentIcon = SECTION_ICONS[section];

  return (
    <Stack gap="md" maw={1200}>
      <PrintDialog opened={printOpened} source={printSource} onClose={closePrint} />
      {nameDialog}
      <SaveConflictDialog
        storedAt={conflict?.updatedAt}
        onLoad={loadStored}
        onOverwrite={overwriteStored}
        onClose={() => setConflict(undefined)}
      />
      {/* Toolbar: back, title, state, actions */}
      <Paper
        withBorder
        radius="lg"
        p="sm"
        className="sticky top-0 z-20 bg-background/95 backdrop-blur"
      >
        {/* On phones the actions move under the title, so the title stays readable */}
        <Group gap="sm" className="gap-y-1.5">
          <Group gap="sm" wrap="nowrap" className="min-w-0 flex-[1_1_14rem]">
            <Tooltip label={tr("profileEditor.back")}>
              <ActionIcon
                variant="subtle"
                color="gray"
                size="lg"
                onClick={() => navigate("/profiles")}
                aria-label={tr("profileEditor.back")}
              >
                <ArrowLeft size={18} />
              </ActionIcon>
            </Tooltip>
            {/* Side by side from `lg`: the section column sticks right under this toolbar */}
            <div className="flex min-w-0 flex-1 flex-col lg:flex-row lg:items-center lg:gap-3">
              <TextInput
                value={title}
                onChange={(event) => setTitle(event.currentTarget.value)}
                maxLength={titleSchema.maxLength}
                variant="unstyled"
                size="lg"
                fw={600}
                placeholder={tr("profiles.titleLabel")}
                error={titleMissing ? tr("profileEditor.titleRequired") : undefined}
                aria-label={tr("profiles.titleLabel")}
                className="lg:min-w-0 lg:flex-1"
              />
              <TextInput
                value={project}
                onChange={(event) => setProject(event.currentTarget.value)}
                maxLength={projectSchema.maxLength}
                variant="unstyled"
                placeholder={tr("profiles.projectLabel")}
                aria-label={tr("profiles.projectLabel")}
                className="lg:min-w-0 lg:flex-1"
                styles={{ input: { height: 26, minHeight: 26, color: "var(--mantine-color-dimmed)" } }}
              />
            </div>
            <ActionIcon
              variant="default"
              size="lg"
              onClick={openPrint}
              disabled={jsonDirty}
              aria-label={tr("print.open")}
              hiddenFrom="sm"
            >
              <Printer size={16} />
            </ActionIcon>
          </Group>
          <Group gap={6} wrap="nowrap" ml="auto" className="shrink-0">
            {dirty ? (
              <Badge color="orange" variant="light" className="shrink-0">
                {tr("profileEditor.unsaved")}
              </Badge>
            ) : (
              <Badge color="green" variant="light" className="shrink-0">
                {tr("profileEditor.allSaved")}
              </Badge>
            )}
            <FileButton onChange={onImport} accept="application/json,.json">
              {(props) => (
                <Button {...props} variant="default" size="sm" leftSection={<FileUp size={15} />} visibleFrom="sm">
                  {tr("profiles.import")}
                </Button>
              )}
            </FileButton>
            <Button variant="default" size="sm" leftSection={<Download size={15} />} onClick={onExport} visibleFrom="sm">
              {tr("profiles.export")}
            </Button>
            <Menu position="bottom-end" shadow="md">
              <Menu.Target>
                <ActionIcon variant="default" size="lg" aria-label={tr("profiles.actions")}>
                  <MoreHorizontal size={16} />
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                <FileButton onChange={onImport} accept="application/json,.json">
                  {(props) => (
                    <Menu.Item {...props} leftSection={<FileUp size={14} />} hiddenFrom="sm">
                      {tr("profiles.import")}
                    </Menu.Item>
                  )}
                </FileButton>
                <Menu.Item leftSection={<Download size={14} />} onClick={onExport} hiddenFrom="sm">
                  {tr("profiles.export")}
                </Menu.Item>
                <Menu.Item leftSection={<RotateCcw size={14} />} onClick={discard} disabled={!dirty}>
                  {tr("profileEditor.discard")}
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
            <Tooltip label={tr("profileEditor.json.finishFirst")} disabled={!jsonDirty}>
              <Button
                variant="default"
                size="sm"
                leftSection={<Printer size={15} />}
                onClick={openPrint}
                disabled={jsonDirty}
                visibleFrom="sm"
              >
                {tr("print.open")}
              </Button>
            </Tooltip>
            <Group gap={1} wrap="nowrap">
              <Tooltip
                label={
                  jsonDirty
                    ? tr("profileEditor.json.finishFirst")
                    : issues.length > 0
                      ? tr("profileEditor.fixIssues", { count: issues.length })
                      : "⌘/Ctrl + S"
                }
              >
                <Button
                  size="sm"
                  leftSection={<Save size={15} />}
                  onClick={() => void save()}
                  disabled={!canSave}
                  loading={saving}
                  // No icon on phones: the row has to fit in the toolbar (Mantine's `sm` is Tailwind's `md`)
                  className="rounded-r-none max-md:[&_[data-position=left]]:hidden"
                >
                  {tr("profiles.save")}
                </Button>
              </Tooltip>
              <Menu position="bottom-end" shadow="md">
                <Menu.Target>
                  <ActionIcon
                    variant="filled"
                    h={36}
                    w={28}
                    miw={28}
                    disabled={!canStore}
                    aria-label={tr("profileEditor.saveOptions")}
                    className="rounded-l-none"
                  >
                    <ChevronDown size={16} />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item leftSection={<CopyPlus size={14} />} onClick={() => void saveAsNew()}>
                    {tr("profileEditor.saveAsNew")}
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
            </Group>
          </Group>
        </Group>
      </Paper>

      {serverErrors.length > 0 && (
        <Alert
          color="red"
          title={tr("profileEditor.rejected")}
          withCloseButton
          onClose={() => setServerErrors([])}
        >
          <List size="sm">
            {serverErrors.map((message) => (
              <List.Item key={message}>{message}</List.Item>
            ))}
          </List>
        </Alert>
      )}

      <SegmentedControl
        value={onPage ? "page" : "form"}
        onChange={(view) => leaveJson(() => show(view === "page" ? "page" : "form", section))}
        data={[
          { value: "form", label: tr("profileEditor.view.form") },
          { value: "page", label: tr("profileEditor.view.page") },
        ]}
        aria-label={tr("profileEditor.view.label")}
        className="self-start"
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        {/* Section navigation on phones and tablets: a picker with the previous and next section */}
        <Group gap={6} wrap="nowrap" className="lg:hidden">
          <ActionIcon
            variant="default"
            size="input-md"
            onClick={() => previous && selectSection(previous)}
            disabled={!previous}
            aria-label={tr("profileEditor.sectionNav.previous")}
          >
            <ChevronLeft size={18} />
          </ActionIcon>
          <Select
            data={sectionOptions}
            value={section}
            onChange={(value) => isSection(value) && selectSection(value)}
            allowDeselect={false}
            withCheckIcon={false}
            aria-label={tr("profileEditor.sectionNav.label")}
            leftSection={<CurrentIcon size={16} />}
            renderOption={({ option }) => {
              const sectionId = option.value as SectionId;
              const Icon = SECTION_ICONS[sectionId];
              const count = sectionCount(sectionId);
              return (
                <Group gap="sm" wrap="nowrap" w="100%">
                  <Indicator color="red" size={7} offset={2} disabled={!sectionHasIssues(sectionId)}>
                    <Icon size={16} />
                  </Indicator>
                  <Text size="sm" style={{ flex: 1 }}>
                    {option.label}
                  </Text>
                  {count !== undefined && (
                    <Badge size="xs" variant="light" color="gray" circle>
                      {count}
                    </Badge>
                  )}
                </Group>
              );
            }}
            comboboxProps={{ shadow: "md" }}
            maxDropdownHeight={400}
            style={{ flex: 1, minWidth: 0 }}
            error={sectionHasIssues(section) || undefined}
          />
          <ActionIcon
            variant="default"
            size="input-md"
            onClick={() => next && selectSection(next)}
            disabled={!next}
            aria-label={sectionNext || tr("profileEditor.sectionNav.label")}
          >
            <ChevronRight size={18} />
          </ActionIcon>
        </Group>

        {/* Section navigation on wide screens: a column of every section */}
        <Paper
          withBorder
          radius="lg"
          p={6}
          className="sticky top-20 hidden max-h-[calc(100vh-6rem)] w-60 shrink-0 overflow-y-auto lg:block"
        >
          <div className="flex flex-col gap-1">
            {SECTION_IDS.map((sectionId) => {
              const Icon = SECTION_ICONS[sectionId];
              const count = sectionCount(sectionId);
              return (
                <NavLink
                  key={sectionId}
                  active={section === sectionId}
                  onClick={() => selectSection(sectionId)}
                  label={tr(`profileEditor.sections.${sectionId}.title`)}
                  leftSection={
                    <Indicator
                      color="red"
                      size={7}
                      offset={2}
                      disabled={!sectionHasIssues(sectionId)}
                    >
                      <Icon size={16} />
                    </Indicator>
                  }
                  rightSection={
                    count !== undefined && (
                      <Badge size="xs" variant="light" color="gray" circle>
                        {count}
                      </Badge>
                    )
                  }
                  className="rounded-md"
                  style={{ whiteSpace: "nowrap" }}
                />
              );
            })}
          </div>
        </Paper>

        <ResumeFormProvider
          content={content}
          change={change}
          update={update}
          issues={issues}
          trackJsonDraft={trackJsonDraft}
        >
          {onPage ? (
            <div className="min-w-0 flex-1">
              <SectionErrorBoundary>
                <PageEditor key={formVersion} ref={pageEditor} active={!printOpened} />
              </SectionErrorBoundary>
            </div>
          ) : (
            /* The selected section */
            <Paper withBorder radius="lg" p={{ base: "md", sm: "lg" }} className="min-w-0 flex-1">
              <SectionForm key={`${section}-${formVersion}`} id={section} />
              {next && (
                <Group justify="flex-end" mt="lg" className="lg:hidden">
                  <Button
                    variant="light"
                    rightSection={<ArrowRight size={16} />}
                    onClick={() => selectSection(next)}
                  >
                    {sectionNext}
                  </Button>
                </Group>
              )}
            </Paper>
          )}
        </ResumeFormProvider>
      </div>
    </Stack>
  );
}
