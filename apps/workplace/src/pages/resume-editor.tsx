import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Center,
  ColorInput,
  Group,
  Loader,
  Paper,
  SegmentedControl,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useHotkeys } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { ArrowLeft, FileDown, Save } from "lucide-react";
import { ProfileDataService, ResumesService } from "@repo/api-client";
import { downloadBlob, personalOrgId, statusOf } from "../features/profile-data/api";
import { useProfileT } from "../features/profile-data/i18n";
import type { ProfileData } from "../features/profile-data/model/types";
import { printResume, templateCatalog, type PrintRequest } from "../features/resumes/api";
import { ProfilePicker, type PickedProfile } from "../features/resumes/components/profile-picker";
import { ResumePreview } from "../features/resumes/components/resume-preview";
import { TemplatePicker } from "../features/resumes/components/template-picker";
import { pdfFileName } from "../features/resumes/model/file-name";
import {
  draftSnapshot,
  LANGUAGE_NAMES,
  offers,
  RESUME_LANGUAGES,
  resolveSettings,
  resumeLanguageOf,
  settingsToSave,
  type CatalogTemplate,
  type Resume,
  type ResumeDraft,
  type ResumeLanguage,
  type ResumeSettings,
} from "../features/resumes/model/settings";

/** Same limit as `RESUME_TITLE_MAX_LENGTH` of the api. */
const TITLE_MAX_LENGTH = 200;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

type Loaded = {
  orgId: string;
  templates: CatalogTemplate[];
  /** The stored resume; absent while creating one. */
  resume?: Resume;
};

/**
 * The profile a new resume starts from: the one in `?profile=` when it is
 * there, else the latest changed; undefined when the organization has none.
 */
async function firstProfile(orgId: string, seed: string | null): Promise<ProfileData | undefined> {
  if (seed) {
    try {
      return await ProfileDataService.profileDataControllerFindOne(seed, orgId);
    } catch (error) {
      if (statusOf(error) !== 404) throw error;
    }
  }
  const { items } = await ProfileDataService.profileDataControllerFindPage(orgId, 1);
  const latest = items[0];
  return latest && ProfileDataService.profileDataControllerFindOne(latest.id, orgId);
}

/**
 * Creates a resume (`/resumes/new`, optionally `?profile=<id>`) or edits one
 * (`/resumes/:id`): pick profile data, a template and its settings, and see
 * the result as the renderer lays it out.
 */
export function ResumeEditorPage() {
  const { id } = useParams();
  const isNew = id === undefined;
  const [searchParams] = useSearchParams();
  const { tr, locale } = useProfileT();
  const navigate = useNavigate();

  const [loaded, setLoaded] = useState<Loaded>();
  const [loadError, setLoadError] = useState<"notFound" | "failed">();
  const [draft, setDraft] = useState<ResumeDraft>();
  const [saved, setSaved] = useState("");
  const [titleEdited, setTitleEdited] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [printing, setPrinting] = useState(false);
  // What seeds a new resume, taken once: changing the interface language
  // later must not reset the draft.
  const [seedLanguage] = useState(() => resumeLanguageOf(locale));
  const [seedProfile] = useState(() => searchParams.get("profile"));
  const [seedTemplate] = useState(() => searchParams.get("template"));
  /** The profile data the draft shows, as the picker names it. */
  const [picked, setPicked] = useState<PickedProfile>();
  /** Whole records of the profiles picked so far, for the preview. */
  const [records, setRecords] = useState<Record<string, ProfileData>>({});
  const asked = useRef(new Set<string>());

  const remember = useCallback((record: ProfileData) => {
    asked.current.add(record.id);
    setRecords((current) => ({ ...current, [record.id]: record }));
  }, []);

  const accept = useCallback((resume: Resume, templates: CatalogTemplate[]) => {
    const next: ResumeDraft = {
      title: resume.title,
      profileDataId: resume.profileDataId,
      templateId: resume.templateId,
      settings: resume.settings,
    };
    setDraft(next);
    setSaved(draftSnapshot(next, templates.find((t) => t.id === resume.templateId)));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadError(undefined);
    void (async () => {
      try {
        const orgId = await personalOrgId();
        const [templates, resume] = await Promise.all([
          templateCatalog(),
          id === undefined ? undefined : ResumesService.resumesControllerFindOne(id, orgId),
        ]);
        // The list has no documents: the profile shown is loaded whole.
        const record = resume
          ? await ProfileDataService.profileDataControllerFindOne(resume.profileDataId, orgId)
          : await firstProfile(orgId, seedProfile);
        if (cancelled) return;
        setLoaded({ orgId, templates, resume });
        if (record) {
          remember(record);
          setPicked({ id: record.id, title: record.title });
        }
        if (resume) {
          accept(resume, templates);
        } else {
          setDraft({
            title: record?.title ?? "",
            profileDataId: record?.id ?? "",
            templateId: (templates.find((t) => t.id === seedTemplate) ?? templates[0])?.id ?? "",
            settings: { language: seedLanguage },
          });
          setSaved("");
          setTitleEdited(false);
        }
      } catch (error) {
        if (!cancelled) setLoadError(statusOf(error) === 404 ? "notFound" : "failed");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, accept, remember, seedLanguage, seedProfile, seedTemplate]);

  // Loads the whole record of a profile picked from the list.
  const profileDataId = draft?.profileDataId;
  useEffect(() => {
    if (!loaded || !profileDataId || asked.current.has(profileDataId)) return;
    asked.current.add(profileDataId);
    ProfileDataService.profileDataControllerFindOne(profileDataId, loaded.orgId).then(remember, () => {
      asked.current.delete(profileDataId);
      notifications.show({ color: "red", message: tr("resumeEditor.profileFailed") });
    });
  }, [loaded, profileDataId, remember, tr]);

  const template = loaded?.templates.find((t) => t.id === draft?.templateId);
  const profile = profileDataId ? records[profileDataId] : undefined;
  const fallbackLanguage = resumeLanguageOf(locale);
  const shown = useMemo(
    () => (template && draft ? resolveSettings(template, draft.settings, fallbackLanguage) : undefined),
    [template, draft, fallbackLanguage],
  );

  const title = draft?.title.trim() ?? "";
  const valid =
    draft !== undefined &&
    title !== "" &&
    draft.title.length <= TITLE_MAX_LENGTH &&
    profile !== undefined &&
    template !== undefined;
  const dirty = draft !== undefined && draftSnapshot(draft, template) !== saved;
  const canSave = valid && dirty && !saving;

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const setSetting = <K extends keyof ResumeSettings>(key: K, value: ResumeSettings[K]) =>
    setDraft((current) => current && { ...current, settings: { ...current.settings, [key]: value } });

  const chooseProfile = (next: PickedProfile) => {
    setPicked(next);
    setDraft((current) =>
      current && {
        ...current,
        profileDataId: next.id,
        title: titleEdited ? current.title : next.title,
      },
    );
  };

  const save = async () => {
    if (!canSave || !loaded || !draft || !template) return;
    setSaving(true);
    const body = {
      title,
      profileDataId: draft.profileDataId,
      templateId: draft.templateId,
      settings: settingsToSave(template, draft.settings),
    };
    try {
      if (isNew) {
        const created = await ResumesService.resumesControllerCreate(loaded.orgId, body);
        // Mark it saved first, so leaving the page does not ask.
        accept(created, loaded.templates);
        notifications.show({ color: "green", message: tr("resumeEditor.created") });
        navigate(`/resumes/${created.id}`, { replace: true });
      } else {
        const updated = await ResumesService.resumesControllerUpdate(id, loaded.orgId, body);
        accept(updated, loaded.templates);
        notifications.show({ color: "green", message: tr("resumeEditor.saved") });
      }
    } catch {
      notifications.show({ color: "red", message: tr("resumeEditor.saveFailed") });
    } finally {
      setSaving(false);
    }
  };

  /** What the preview shows and the PDF prints: the draft, saved or not. */
  const rendered: PrintRequest | undefined =
    template && profile && draft
      ? {
          templateId: template.id,
          settings: {
            ...settingsToSave(template, draft.settings),
            // A resume without a language is shown as the editor shows it.
            language: shown?.language,
          },
          data: profile.content,
        }
      : undefined;

  const downloadPdf = async () => {
    if (!rendered || printing) return;
    setPrinting(true);
    try {
      downloadBlob(pdfFileName(title), await printResume(rendered));
    } catch {
      notifications.show({ color: "red", message: tr("resumeEditor.pdfFailed") });
    } finally {
      setPrinting(false);
    }
  };

  useHotkeys([["mod+S", () => void save()]], []);

  if (loadError) {
    return (
      <Alert
        color={loadError === "notFound" ? "yellow" : "red"}
        title={tr(`resumeEditor.${loadError}`)}
        maw={600}
      >
        <Button component={Link} to="/resumes" size="xs" variant="light" mt="xs">
          {tr("resumeEditor.back")}
        </Button>
      </Alert>
    );
  }

  if (!loaded || !draft) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }

  if (!picked) {
    return (
      <Alert color="yellow" title={tr("resumeEditor.noProfiles")} maw={600}>
        <Text size="sm">{tr("resumeEditor.noProfilesText")}</Text>
        <Button component={Link} to="/profiles" size="xs" variant="light" mt="sm">
          {tr("resumeEditor.toProfiles")}
        </Button>
      </Alert>
    );
  }

  return (
    // On wide screens the editor fills the viewport (minus the shell's padding)
    // and the settings and the preview scroll on their own.
    <Stack gap="lg" className="lg:h-[calc(100dvh-3rem)]">
      {/* On phones the buttons move under the title, so the title stays readable */}
      <Group justify="space-between" gap="md" className="shrink-0 gap-y-2">
        <Group gap="sm" wrap="nowrap" className="min-w-0 flex-[1_1_14rem]">
          <ActionIcon
            component={Link}
            to="/resumes"
            variant="subtle"
            color="gray"
            aria-label={tr("resumeEditor.back")}
          >
            <ArrowLeft size={18} />
          </ActionIcon>
          <Title order={2} className="truncate">
            {isNew ? tr("resumeEditor.newTitle") : loaded.resume?.title}
          </Title>
          {dirty && !isNew && (
            <Badge color="yellow" variant="light" tt="none">
              {tr("resumeEditor.unsaved")}
            </Badge>
          )}
        </Group>
        <Group gap="sm" wrap="nowrap" ml="auto" className="shrink-0">
          <Button
            variant="default"
            leftSection={<FileDown size={16} />}
            onClick={() => void downloadPdf()}
            disabled={!rendered}
            loading={printing}
            visibleFrom="sm"
          >
            {tr("resumeEditor.downloadPdf")}
          </Button>
          <ActionIcon
            variant="default"
            size="input-sm"
            onClick={() => void downloadPdf()}
            disabled={!rendered}
            loading={printing}
            aria-label={tr("resumeEditor.downloadPdf")}
            hiddenFrom="sm"
          >
            <FileDown size={16} />
          </ActionIcon>
          <Button
            leftSection={<Save size={16} />}
            onClick={() => void save()}
            disabled={!canSave}
            loading={saving}
          >
            {isNew ? tr("resumeEditor.create") : tr("resumeEditor.save")}
          </Button>
        </Group>
      </Group>

      <div className="grid items-start gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-[360px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:items-stretch">
        <Stack gap="md" className="lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
          <Paper withBorder radius="lg" p="md">
            <Stack gap="sm">
              <TextInput
                label={tr("resumeEditor.titleLabel")}
                value={draft.title}
                maxLength={TITLE_MAX_LENGTH}
                required
                error={title === "" ? tr("resumeEditor.titleRequired") : undefined}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setTitleEdited(true);
                  setDraft((current) => current && { ...current, title: value });
                }}
              />
              <ProfilePicker orgId={loaded.orgId} value={picked} onChange={chooseProfile} />
            </Stack>
          </Paper>

          <Paper withBorder radius="lg" p="md">
            <Text fw={600} size="sm" mb="xs">
              {tr("resumeEditor.templateLabel")}
            </Text>
            <TemplatePicker
              templates={loaded.templates}
              value={draft.templateId}
              locale={locale}
              onChange={(templateId) =>
                setDraft((current) => current && { ...current, templateId })
              }
            />
            {!template && (
              <Text size="sm" c="red" mt="xs">
                {tr("resumeEditor.unknownTemplate")}
              </Text>
            )}
          </Paper>

          {template && shown && (
            <Paper withBorder radius="lg" p="md">
              <Stack gap="sm">
                <Text fw={600} size="sm">
                  {tr("resumeEditor.settingsTitle")}
                </Text>
                {offers(template, "accentColor") && (
                  <ColorInput
                    label={tr("resumeEditor.accentColor")}
                    format="hex"
                    value={shown.accentColor}
                    swatches={["#1f2937", "#0f766e", "#1d4ed8", "#7c3aed", "#be123c", "#b45309"]}
                    onChange={(value) => {
                      if (HEX_COLOR.test(value)) setSetting("accentColor", value.toLowerCase());
                    }}
                  />
                )}
                {offers(template, "tagStyle") && (
                  <div>
                    <Text size="sm" fw={500} mb={4}>
                      {tr("resumeEditor.tagStyle")}
                    </Text>
                    <SegmentedControl
                      fullWidth
                      value={shown.tagStyle}
                      onChange={(value) => setSetting("tagStyle", value as "plain" | "pill")}
                      data={[
                        { value: "plain", label: tr("resumeEditor.tagStylePlain") },
                        { value: "pill", label: tr("resumeEditor.tagStylePill") },
                      ]}
                    />
                  </div>
                )}
                {offers(template, "showPhoto") && (
                  <Switch
                    label={tr("resumeEditor.showPhoto")}
                    checked={shown.showPhoto}
                    onChange={(event) => setSetting("showPhoto", event.currentTarget.checked)}
                  />
                )}
                <Switch
                  label={tr("resumeEditor.showSkillLevel")}
                  description={tr("resumeEditor.showSkillLevelHint")}
                  checked={shown.showSkillLevel}
                  onChange={(event) => setSetting("showSkillLevel", event.currentTarget.checked)}
                />
                <Switch
                  label={tr("resumeEditor.splitText")}
                  description={tr("resumeEditor.splitTextHint")}
                  checked={shown.splitText}
                  onChange={(event) => setSetting("splitText", event.currentTarget.checked)}
                />
                <Select
                  label={tr("resumeEditor.language")}
                  description={tr("resumeEditor.languageHint")}
                  data={RESUME_LANGUAGES.map((language) => ({
                    value: language,
                    label: LANGUAGE_NAMES[language],
                  }))}
                  value={shown.language}
                  onChange={(value) => value && setSetting("language", value as ResumeLanguage)}
                  allowDeselect={false}
                />
              </Stack>
            </Paper>
          )}
        </Stack>

        <div className="lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
          {rendered && (
            <ResumePreview
              templateId={rendered.templateId}
              settings={rendered.settings ?? {}}
              data={rendered.data}
              title={tr("resumeEditor.previewTitle")}
              failedText={tr("resumeEditor.previewFailed")}
            />
          )}
        </div>
      </div>
    </Stack>
  );
}
