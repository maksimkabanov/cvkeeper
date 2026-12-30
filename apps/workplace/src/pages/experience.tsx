import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import { Badge, Button, Group, Paper, Stack, Text } from "@mantine/core";
import { useHotkeys } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { FileUser, ListPlus, Save } from "lucide-react";
import { ProfileDataService } from "@repo/api-client";
import { LoadFailed } from "../components/load-failed";
import { PageLoader } from "../components/page-loader";
import { useCompany } from "../features/company/use-company";
import { AddFromProfiles } from "../features/experience/add-from-profiles";
import { ExperienceHeading } from "../features/experience/experience-heading";
import { EXPERIENCE_SECTIONS, type ExperienceSection, experienceOf } from "../features/experience/model/sections";
import { useExperience } from "../features/experience/use-experience";
import { TOOLBAR_ID } from "../features/page-editor/toolbar-height";
import { usePageTitle } from "../features/page-title/use-page-title";
import { finishTyping } from "../features/profile-data/components/finish-typing";
import { ResumeFormProvider } from "../features/profile-data/components/resume-form";
import { SaveConflictDialog } from "../features/profile-data/components/save-conflict-dialog";
import { SectionNav } from "../features/profile-data/components/section-nav";
import { SectionForm, type SectionId } from "../features/profile-data/components/sections";
import { useProfileT } from "../features/profile-data/i18n";
import { sectionOfIssue } from "../features/profile-data/model/employer-projects";
import { openEntry } from "../features/profile-data/model/entries";
import { type JsonResume, type Path, parsePath } from "../features/profile-data/model/types";
import { validateResume } from "../features/profile-data/model/validate";
import { useJsonTools } from "../features/profile-json/use-json-tools";
import { useUnsavedChanges } from "../features/unsaved/use-unsaved-changes";
import { ChooseProfile } from "../features/vacancies/choose-profile";

const isSection = (value: string | null): value is ExperienceSection =>
  (EXPERIENCE_SECTIONS as (string | null)[]).includes(value);

/** All a person has done, more than fits into a resume: resumes are picked from it. */
export function ExperiencePage() {
  const { tr } = useProfileT();
  usePageTitle(tr("experience.title"));
  const { status } = useCompany();
  const experience = useExperience();
  const { content } = experience;
  /** The person begins with an empty form. */
  const [blank, setBlank] = useState(false);
  const [adding, setAdding] = useState<"asked" | "start">();

  // For individuals: in a company it would belong to the employee
  if (status?.company) return <Navigate to="/profiles" replace />;

  const starts = experience.isNew && !experience.dirty && !blank;
  return (
    <Stack gap="lg" maw={1200}>
      <ExperienceHeading tab="experience" />
      {!experience.ready ? (
        experience.failed ? (
          <LoadFailed title={tr("experience.loadFailed")} onRetry={experience.reload} />
        ) : (
          <PageLoader />
        )
      ) : starts ? (
        <Start
          onBlank={() => setBlank(true)}
          onProfile={(chosen) => {
            experience.replace(experienceOf(chosen));
            // Also when the profile had nothing to take
            setBlank(true);
            setAdding("start");
          }}
        />
      ) : (
        <Editor experience={experience} onAddFromProfiles={() => setAdding("asked")} />
      )}
      <AddFromProfiles
        opened={adding !== undefined}
        skipsEmpty={adding === "start"}
        into={content}
        onAdd={experience.replace}
        onClose={() => setAdding(undefined)}
      />
    </Stack>
  );
}

/** Few people would fill in a long form: the history begins as a copy of a profile. */
function Start({ onBlank, onProfile }: { onBlank: () => void; onProfile: (content: JsonResume) => void }) {
  const { tr } = useProfileT();
  const [choosing, setChoosing] = useState(false);

  const choose = async (id: string) => {
    setChoosing(false);
    try {
      onProfile((await ProfileDataService.profileDataControllerFindOne(id)).content as JsonResume);
    } catch {
      notifications.show({ color: "red", message: tr("profileEditor.failed") });
    }
  };

  return (
    <Paper withBorder radius="lg" p="xl">
      <Stack align="center" gap="md">
        <Text ta="center" maw={520}>
          {tr("experience.start.text")}
        </Text>
        <Group justify="center" gap="xs">
          <Button leftSection={<FileUser size={16} />} onClick={() => setChoosing(true)}>
            {tr("experience.start.profile")}
          </Button>
          <Button variant="default" onClick={onBlank}>
            {tr("experience.start.blank")}
          </Button>
        </Group>
      </Stack>
      <ChooseProfile
        title={tr("experience.start.choose")}
        opened={choosing}
        onClose={() => setChoosing(false)}
        onChoose={(id) => void choose(id)}
      />
    </Paper>
  );
}

function Editor({
  experience,
  onAddFromProfiles,
}: {
  experience: ReturnType<typeof useExperience>;
  onAddFromProfiles: () => void;
}) {
  const { tr, locale } = useProfileT();
  const jsonText = useJsonTools()?.jsonTexts(locale);
  const { content, update, saving, conflict } = experience;
  const [searchParams, setSearchParams] = useSearchParams();
  const asked = searchParams.get("section");
  const section: ExperienceSection = isSection(asked) ? asked : "work";
  const [target, setTarget] = useState<Path>();
  /** Open JSON editors with text not put into `content` yet. */
  const [jsonDrafts, setJsonDrafts] = useState(0);
  const trackJsonDraft = useCallback(() => {
    setJsonDrafts((count) => count + 1);
    return () => setJsonDrafts((count) => count - 1);
  }, []);

  const issues = useMemo(() => validateResume(content), [content]);
  const jsonDirty = jsonDrafts > 0;
  const dirty = experience.dirty || jsonDirty;
  useUnsavedChanges(dirty);

  const open = (next: SectionId) => {
    setTarget(undefined);
    setSearchParams(next === "work" ? {} : { section: next }, { replace: true });
  };
  /** The other section takes the place of the JSON editors that are open. */
  const leaveJson = (go: () => void) => {
    if (!jsonDirty || !jsonText) return go();
    modals.openConfirmModal({
      title: jsonText("editor.leaveTitle"),
      children: <Text size="sm">{jsonText("editor.leaveText")}</Text>,
      labels: { confirm: jsonText("editor.leave"), cancel: jsonText("editor.stay") },
      confirmProps: { color: "red" },
      onConfirm: go,
    });
  };
  const addTo = (id: SectionId) =>
    leaveJson(() => {
      const next = openEntry(content, { path: [id] });
      update(() => next.content);
      open(id);
      if (next.index !== undefined) setTarget([id, next.index]);
    });

  const save = () => {
    if (!dirty || saving || conflict) return;
    const [issue] = issues;
    if (jsonDirty) {
      notifications.show({ color: "yellow", message: jsonText?.("editor.finishFirst") });
    } else if (issue) {
      notifications.show({ color: "yellow", message: tr("profileEditor.fixIssues", { count: issues.length }) });
      const place = sectionOfIssue(content, issue.path);
      open(isSection(place) ? place : "work");
      setTarget(parsePath(issue.path));
    } else {
      void experience.save();
    }
  };
  const latestSave = useRef(save);
  useLayoutEffect(() => {
    latestSave.current = save;
  });
  useHotkeys(
    [
      [
        "mod+S",
        () => {
          const field = finishTyping();
          // First, so that a field to fix can take it
          field?.focus({ preventScroll: true });
          latestSave.current();
        },
      ],
    ],
    [],
  );

  const position = EXPERIENCE_SECTIONS.indexOf(section);
  return (
    <>
      <SaveConflictDialog
        title={tr("experience.conflict")}
        storedAt={conflict?.storedAt}
        onLoad={() => conflict?.load()}
        onOverwrite={() => conflict?.overwrite()}
        onClose={() => conflict?.close()}
      />
      <Paper id={TOOLBAR_ID} withBorder radius="lg" p="sm" className="sticky top-0 z-20 bg-background/95 backdrop-blur">
        <Group gap="xs">
          <Button variant="default" leftSection={<ListPlus size={16} />} onClick={onAddFromProfiles} disabled={jsonDirty}>
            {tr("experience.fromProfiles")}
          </Button>
          <Group gap="xs" ml="auto">
            <Badge color={dirty ? "orange" : "green"} variant="light" visibleFrom="xs">
              {tr(dirty ? "profileEditor.unsaved" : "profileEditor.allSaved")}
            </Badge>
            {experience.dirty && (
              <Button
                variant="subtle"
                color="gray"
                disabled={saving}
                onClick={() =>
                  modals.openConfirmModal({
                    title: tr("profileEditor.unsavedTitle"),
                    children: <Text size="sm">{tr("profileEditor.unsavedText")}</Text>,
                    labels: { confirm: tr("profileEditor.discard"), cancel: tr("experience.cancel") },
                    confirmProps: { color: "red" },
                    onConfirm: () => experience.discard(),
                  })
                }
              >
                {tr("profileEditor.discard")}
              </Button>
            )}
            <Button leftSection={<Save size={16} />} disabled={!dirty} loading={saving} onClick={save}>
              {tr("profiles.save")}
            </Button>
          </Group>
        </Group>
      </Paper>
      <ResumeFormProvider
        content={content}
        change={experience.change}
        update={update}
        issues={issues}
        trackJsonDraft={trackJsonDraft}
        target={target}
        onReached={() => setTarget(undefined)}
        replaced={experience.formVersion}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
          <SectionNav
            sections={EXPERIENCE_SECTIONS}
            heading={tr("experience.inHistory")}
            content={content}
            section={section}
            hasIssues={(id) => issues.some(({ path }) => sectionOfIssue(content, path) === id)}
            onSelect={(id) => id !== section && leaveJson(() => open(id))}
            onAdd={addTo}
            previous={EXPERIENCE_SECTIONS[position - 1]}
            next={EXPERIENCE_SECTIONS[position + 1]}
          />
          <Paper withBorder radius="lg" p={{ base: "md", sm: "lg" }} className="min-w-0 flex-1">
            <SectionForm key={`${section}-${experience.formVersion}`} id={section} />
          </Paper>
        </div>
      </ResumeFormProvider>
    </>
  );
}
