import { useCallback, useEffect, useMemo, useState } from "react";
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
  Download,
  FileUp,
  MoreHorizontal,
  RotateCcw,
  Save,
} from "lucide-react";
import { ProfileDataService } from "@repo/api-client";
import {
  downloadText,
  personalOrgId,
  statusOf,
  validationMessages,
} from "../features/profile-data/api";
import { useResumeImport } from "../features/profile-data/components/resume-import";
import { ResumeFormProvider } from "../features/profile-data/components/resume-form";
import {
  SECTION_ICONS,
  SECTION_IDS,
  SectionForm,
  type SectionId,
} from "../features/profile-data/components/sections";
import { useProfileT } from "../features/profile-data/i18n";
import { cleanResume, setAt } from "../features/profile-data/model/document";
import {
  linkProjects,
  sectionItemCount,
  sectionOfIssue,
} from "../features/profile-data/model/employer-projects";
import { titleSchema } from "../features/profile-data/model/schema";
import { resumeFile } from "../features/profile-data/model/transfer";
import type { JsonResume, Path, ProfileData } from "../features/profile-data/model/types";
import { validateResume } from "../features/profile-data/model/validate";

/** What would be saved: compared with the last save to tell unsaved changes. */
const snapshot = (title: string, content: JsonResume) =>
  JSON.stringify({ title: title.trim(), content: cleanResume(content) });

const isSection = (value: string | null): value is SectionId =>
  value !== null && (SECTION_IDS as string[]).includes(value);

export function ProfileEditorPage() {
  const { id = "" } = useParams();
  const { tr } = useProfileT();
  const navigate = useNavigate();
  const importResume = useResumeImport();
  const [searchParams, setSearchParams] = useSearchParams();
  const section: SectionId = isSection(searchParams.get("section"))
    ? (searchParams.get("section") as SectionId)
    : "basics";

  const [orgId, setOrgId] = useState<string>();
  const [profile, setProfile] = useState<ProfileData>();
  const [loadError, setLoadError] = useState<"notFound" | "failed">();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState<JsonResume>({});
  const [saved, setSaved] = useState("");
  const [saving, setSaving] = useState(false);
  const [serverErrors, setServerErrors] = useState<string[]>([]);

  const accept = useCallback((record: ProfileData) => {
    // Records saved before projects were linked get their links here
    const recordContent = linkProjects(record.content as JsonResume).content;
    setProfile(record);
    setTitle(record.title);
    setContent(recordContent);
    setSaved(snapshot(record.title, recordContent));
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const org = await personalOrgId();
        const record = await ProfileDataService.profileDataControllerFindOne(id, org);
        if (cancelled) return;
        setOrgId(org);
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

  const issues = useMemo(() => validateResume(content), [content]);
  const titleTooLong = title.length > (titleSchema.maxLength ?? Infinity);
  const titleMissing = title.trim() === "";
  const dirty = profile !== undefined && snapshot(title, content) !== saved;
  const canSave = dirty && issues.length === 0 && !titleMissing && !titleTooLong && !saving;

  // Leaving the page or closing the tab with unsaved changes asks first
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const save = async () => {
    if (!canSave || !orgId || !profile) return;
    setSaving(true);
    setServerErrors([]);
    try {
      const updated = await ProfileDataService.profileDataControllerUpdate(profile.id, orgId, {
        title: title.trim(),
        content: cleanResume(content),
      });
      accept(updated);
      notifications.show({ color: "green", message: tr("profileEditor.saved") });
    } catch (error) {
      const messages = validationMessages(error);
      setServerErrors(messages);
      if (messages.length === 0) {
        notifications.show({ color: "red", message: tr("profileEditor.saveFailed") });
      }
    } finally {
      setSaving(false);
    }
  };

  useHotkeys([["mod+S", () => void save()]], []);

  const confirmDiscard = (onConfirm: () => void) => {
    if (!dirty) return onConfirm();
    modals.openConfirmModal({
      title: tr("profileEditor.unsavedTitle"),
      children: <Text size="sm">{tr("profileEditor.unsavedText")}</Text>,
      labels: { confirm: tr("profileEditor.discard"), cancel: tr("profiles.cancel") },
      confirmProps: { color: "red" },
      onConfirm,
    });
  };

  const discard = () =>
    confirmDiscard(() => {
      if (profile) accept(profile);
      setServerErrors([]);
    });

  const onImport = async (file: File | null) => {
    if (!file) return;
    const imported = await importResume(file);
    if (!imported) return;
    modals.openConfirmModal({
      title: tr("profileEditor.import.replaceTitle"),
      children: <Text size="sm">{tr("profileEditor.import.replaceText")}</Text>,
      labels: { confirm: tr("profileEditor.import.replace"), cancel: tr("profiles.cancel") },
      onConfirm: () => setContent(imported.content),
    });
  };

  const onExport = () => {
    const { fileName, text } = resumeFile(title || profile?.title || "", content);
    downloadText(fileName, text);
  };

  const selectSection = (next: SectionId) =>
    setSearchParams(next === "basics" ? {} : { section: next }, { replace: true });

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

  return (
    <Stack gap="md" maw={1200}>
      {/* Toolbar: back, title, state, actions */}
      <Paper
        withBorder
        radius="lg"
        p="sm"
        className="sticky top-0 z-20 bg-background/95 backdrop-blur"
      >
        <Group gap="sm" wrap="nowrap">
          <Tooltip label={tr("profileEditor.back")}>
            <ActionIcon
              variant="subtle"
              color="gray"
              size="lg"
              onClick={() => confirmDiscard(() => navigate("/profiles"))}
              aria-label={tr("profileEditor.back")}
            >
              <ArrowLeft size={18} />
            </ActionIcon>
          </Tooltip>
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
            style={{ flex: 1, minWidth: 0 }}
          />
          {dirty ? (
            <Badge color="orange" variant="light" className="shrink-0">
              {tr("profileEditor.unsaved")}
            </Badge>
          ) : (
            <Badge color="green" variant="light" className="shrink-0">
              {tr("profileEditor.allSaved")}
            </Badge>
          )}
          <Group gap={6} wrap="nowrap" className="shrink-0">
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
            <Tooltip
              label={issues.length > 0 ? tr("profileEditor.fixIssues", { count: issues.length }) : "⌘/Ctrl + S"}
            >
              <Button
                size="sm"
                leftSection={<Save size={15} />}
                onClick={() => void save()}
                disabled={!canSave}
                loading={saving}
              >
                {tr("profiles.save")}
              </Button>
            </Tooltip>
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

      <div className="flex flex-col gap-4 md:flex-row md:items-start">
        {/* Section navigation */}
        <Paper
          withBorder
          radius="lg"
          p={6}
          className="md:sticky md:top-20 md:max-h-[calc(100vh-6rem)] md:w-60 md:shrink-0 md:overflow-y-auto"
        >
          <div className="flex gap-1 overflow-x-auto md:flex-col">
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
                  className="shrink-0 rounded-md md:shrink"
                  style={{ whiteSpace: "nowrap" }}
                />
              );
            })}
          </div>
        </Paper>

        {/* The selected section */}
        <Paper withBorder radius="lg" p={{ base: "md", sm: "lg" }} className="min-w-0 flex-1">
          <ResumeFormProvider content={content} change={change} update={update} issues={issues}>
            <SectionForm key={section} id={section} />
          </ResumeFormProvider>
        </Paper>
      </div>
    </Stack>
  );
}
