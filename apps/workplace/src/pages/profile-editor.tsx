import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router";
import { ActionIcon, Alert, Button, Group, List, Paper, SegmentedControl, Stack, Text, Tooltip } from "@mantine/core";
import { useHotkeys } from "@mantine/hooks";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { ArrowLeft, ArrowRight, FileDown, LayoutTemplate } from "lucide-react";
import { ProfileDraftsService } from "@repo/api-client";
import { PageLoader } from "../components/page-loader";
import { useSaveFile } from "../features/downloads/save-file-context";
import { SectionErrorBoundary } from "../features/error-reports/section-error-boundary";
import { PageEditor, type PageEditorHandle } from "../features/page-editor/components/page-editor";
import { TOOLBAR_ID } from "../features/page-editor/toolbar-height";
import { DOWNLOAD_FROM, EditorActions, EditorNames } from "../features/profile-editor/editor-toolbar";
import { toStore } from "../features/profile-editor/snapshot";
import { useProfileForm } from "../features/profile-editor/use-profile-form";
import { useProfileSaving } from "../features/profile-editor/use-profile-saving";
import { EmployeeFromProfile } from "../features/company/from-profiles/employee-from-profile";
import { RevisionNotice } from "../features/company/revision-notice";
import { OfferedNotice } from "../features/company/offered-notice";
import { recordOf } from "../features/company/offered-profiles";
import { SkillLevelsButton } from "../features/company/skill-levels/skill-levels-button";
import { OwnRevisionNotice } from "../features/company/own-revision-notice";
import { loadWorkingCopy } from "../features/company/working-copy";
import { useAsking } from "../features/waiting/use-asking";
import { useHasEmployees } from "../features/company/employee-queries";
import { useCompany } from "../features/company/use-company";
import { FromExperience } from "../features/experience/from-experience";
import { usePageTitle } from "../features/page-title/use-page-title";
import { statusOf } from "../features/profile-data/api";
import { finishTyping } from "../features/profile-data/components/finish-typing";
import { SaveConflictDialog } from "../features/profile-data/components/save-conflict-dialog";
import { useImportReport } from "../features/profile-data/components/resume-import";
import { ResumeFormProvider } from "../features/profile-data/components/resume-form";
import {
  SECTION_IDS,
  SectionForm,
  type SectionId,
} from "../features/profile-data/components/sections";
import { SectionNav } from "../features/profile-data/components/section-nav";
import { useProfileT } from "../features/profile-data/i18n";
import { ProfileGuide } from "../features/profile-guide/components/profile-guide";
import { isGuideSection, isGuideStep, type GuideStep } from "../features/profile-guide/model/steps";
import { sectionOfIssue } from "../features/profile-data/model/employer-projects";
import { hasSection, openEntry, withoutBlankEntries } from "../features/profile-data/model/entries";
import { titleSchema } from "../features/profile-data/model/schema";
import { useJsonTools } from "../features/profile-json/use-json-tools";
import { parsePath } from "../features/profile-data/model/types";
import { validateResume } from "../features/profile-data/model/validate";
import { SaveSharedDialog } from "../features/resume-links/components/save-shared-dialog";
import { ShareButton } from "../features/resume-links/components/share-button";
import { useResumeLinks } from "../features/resume-links/links-context";
import { PdfAllowance } from "../features/resumes/components/pdf-allowance";
import { PrintDialog } from "../features/resumes/components/print-dialog";
import { usePdfDownload } from "../features/resumes/components/use-pdf-download";
import { useProfileLook } from "../features/resumes/components/use-template-choice";
import { profilePdfName } from "../features/resumes/model/file-name";
import { type ProfileLook } from "../features/resumes/model/profile-look";
import { useHasSkills } from "../features/skills/use-has-skills";
import { useTailoringEnabled } from "../features/tailoring/use-tailoring-enabled";
import { useUnsavedChanges } from "../features/unsaved/use-unsaved-changes";

/** How soon an employee sees a review begin or end. */
const REVIEW_POLL_MS = 20_000;

const REFUSED_NOTICE = "profile-save-refused";

const isSection = (value: string | null): value is SectionId =>
  value !== null && (SECTION_IDS as string[]).includes(value);

/** Another profile is another page: nothing of the last one stays in the form. */
export function ProfileEditorPage({ offered = false }: { offered?: boolean }) {
  const { id = "" } = useParams();
  return <ProfileEditor key={id} id={id} offers={offered} />;
}

/** `offers`: it is a new profile the user offers their company, not one of the company. */
function ProfileEditor({ id, offers }: { id: string; offers: boolean }) {
  const { tr, locale } = useProfileT();
  const { saveFile } = useSaveFile();
  const navigate = useNavigate();
  const jsonTools = useJsonTools();
  const jsonText = jsonTools?.jsonTexts(locale);
  const showReport = useImportReport();
  const { share, sharing } = useResumeLinks();
  const company = useCompany();
  const { mayEdit } = company;
  // One who offers a profile decides on nothing of the company in it
  const manages = company.manages && !offers;
  const hasEmployees = useHasEmployees() === true && !offers;
  /** An employee edits a copy: what they save waits for the company, and the profile stays as it is. */
  const proposes = !mayEdit && !offers;
  /** It is the user's own to print, share and copy. */
  const owns = !proposes && !offers;
  const form = useProfileForm({ id, offers, proposes });
  const { offered, setOffered, revision, setRevision, startsOnPage, profile, setProfile, loadError, setLoadError } = form;
  const { title, content, setContent, ownLook, setOwnLook } = form;
  const { formVersion, target, setTarget, changed, version, accept, loadRecord, restartForm } = form;
  /** A manager has on the screen what the user sent: it stays as it is until they decide or leave. */
  const underReview = Boolean((offers ? offered : proposes ? revision : undefined)?.reviewedUntil);
  const hasExperience = useHasSkills() && owns;
  const tailoring = useTailoringEnabled(!offers);
  const [searchParams, setSearchParams] = useSearchParams();
  const section: SectionId = isSection(searchParams.get("section"))
    ? (searchParams.get("section") as SectionId)
    : "basics";
  /** The page shows the resume itself in place of the form. An address that names only a section is one of the form. */
  const view = searchParams.get("view") ?? (searchParams.has("section") ? "form" : undefined);
  const onPage = view === undefined ? startsOnPage : view === "page";
  const guideParam = searchParams.get("guide");
  /** The step of the guide through a first profile: a blank one of the user's own opens with it. */
  const guide: GuideStep | undefined = !owns
    ? undefined
    : isGuideStep(guideParam)
      ? guideParam
      : view === undefined && !startsOnPage
        ? "basics"
        : undefined;
  const pageEditor = useRef<PageEditorHandle>(null);
  usePageTitle(title);
  const look = useProfileLook(ownLook, (next) => {
    // A profile offered to a company has none yet
    if (!offers) setOwnLook(next);
  });
  const { printing, allowance, download } = usePdfDownload();
  /** The PDF is asked for: it is made of the text once what was being typed is in it. */
  const [pdfWanted, setPdfWanted] = useState(false);
  /** The window that makes an employee of whom the resume names is open: a save meanwhile would meet the link it makes. */
  const [makingEmployee, setMakingEmployee] = useState(false);
  /** Open JSON editors with text not put into `content` yet. */
  const [jsonDrafts, setJsonDrafts] = useState(0);
  const titleInput = useRef<HTMLInputElement>(null);

  const trackJsonDraft = useCallback(() => {
    setJsonDrafts((count) => count + 1);
    return () => setJsonDrafts((count) => count - 1);
  }, []);

  // The dialog for a resume without names is part of the address, so "back" closes it instead of
  // leaving the page with unsaved changes.
  const printOpened = searchParams.has("print") && manages && owns;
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
    () => (printOpened ? { title: title.trim(), content: toStore(content) } : undefined),
    [printOpened, title, content],
  );
  /** The PDF of what is on the screen, saved or not. */
  const downloadPdf = () => {
    if (!look.chosen) return;
    // A tag or a date being typed belongs to it
    finishTyping();
    setPdfWanted(true);
  };

  useEffect(() => {
    if (!pdfWanted || !look.chosen) return;
    setPdfWanted(false);
    const source = { title: title.trim(), content: toStore(content) };
    void download(profilePdfName(source), { ...look.chosen.request, data: source.content });
  }, [pdfWanted, look.chosen, title, content, download]);

  /** The look to save, as the page shows it: also of a profile that has none, or it would change with the next choice for another one. */
  const lookToSave = (): ProfileLook | undefined => (owns ? look.chosen?.request : undefined);
  const {
    saving,
    savingAsNew,
    shared,
    setShared,
    linksUnknown,
    conflict,
    setConflict,
    serverErrors,
    setServerErrors,
    nameDialog,
    store,
    saveOver,
    stopSharingAndSave,
    saveAsNew,
    loadStored,
    overwriteStored,
  } = useProfileSaving({ id, form, offers, proposes, owns, manages, lookToSave, onUnderReview: () => checkReview() });

  const issues = useMemo(() => validateResume(content), [content]);
  const titleTooLong = title.length > (titleSchema.maxLength ?? Infinity);
  const titleMissing = title.trim() === "";
  const jsonDirty = jsonDrafts > 0;
  const dirty = changed || (profile !== undefined && jsonDirty);
  const canStore = !underReview && !jsonDirty && issues.length === 0 && !saving && !savingAsNew && !makingEmployee && !conflict;
  const canSave = dirty && canStore && !titleMissing && !titleTooLong;

  useUnsavedChanges(dirty);

  const latestDirty = useRef(dirty);
  useEffect(() => {
    latestDirty.current = dirty;
  });
  /** Shows what others have saved. With unsaved changes the next save asks what to do with the other version. */
  const showStored = async () => {
    const record = await loadRecord().catch(() => undefined);
    if (!record || latestDirty.current) return;
    accept(record);
    restartForm();
  };

  /** What became of what the user sent; the text on the screen stays while it is not saved. */
  const checkReview = async () => {
    const before = offers ? offered : revision;
    if (!before) return;
    const [now, show] = offers
      ? await ProfileDraftsService.profileDraftsControllerFind(id).then(
          (found) => [found, () => setOffered(found)] as const,
        )
      : await loadWorkingCopy(id).then((copy) => [copy.revision, () => setRevision(copy.revision)] as const);
    // The review began or ended; anything else is another text or a decision
    if (now?.status === before.status && now.updatedAt === before.updatedAt) return show();
    if (dirty || saving) return show();
    await reloadCopy();
  };
  useAsking((offers ? offered : revision)?.status === "PENDING" && !saving, checkReview, REVIEW_POLL_MS);

  /** Says why the form cannot be saved, and leads to what is to be fixed. */
  const explainRefusal = () => {
    const [issue] = issues;
    if (jsonDirty) {
      notifications.show({ id: REFUSED_NOTICE, color: "yellow", message: jsonText?.("editor.finishFirst") });
    } else if (titleMissing || titleTooLong) {
      titleInput.current?.focus();
    } else if (issue) {
      notifications.show({
        id: REFUSED_NOTICE,
        color: "yellow",
        message: tr("profileEditor.fixIssues", { count: issues.length }),
      });
      const place = sectionOfIssue(content, issue.path);
      if (guide && isGuideSection(place)) showGuide(place);
      else show("form", isSection(place) ? place : "basics");
      setTarget(parsePath(issue.path));
    }
  };

  const busy = saving || savingAsNew || underReview || conflict !== undefined;
  const save = async (quiet = false) => {
    // Not under a window: its question would open behind the one with the links
    if (!profile || !version || !dirty || busy || shared || sharing) return;
    if (!canSave) return printOpened ? undefined : explainRefusal();
    notifications.hide(REFUSED_NOTICE);
    await saveOver({ ...profile, updatedAt: version }, quiet);
  };

  const latestSave = useRef(save);
  useLayoutEffect(() => {
    latestSave.current = save;
  });
  const saveTyped = () => {
    const field = finishTyping();
    // First, so that a field to fix can take it
    field?.focus({ preventScroll: true });
    void latestSave.current();
  };

  /** After the employee took their changes back: the version of the company again. */
  const reloadCopy = async () => {
    try {
      accept(await loadRecord());
      restartForm();
    } catch (error) {
      setLoadError(statusOf(error) === 404 ? "notFound" : "failed");
    }
  };

  useHotkeys([["mod+S", saveTyped]], []);

  const discard = () =>
    modals.openConfirmModal({
      title: tr("profileEditor.unsavedTitle"),
      children: <Text size="sm">{tr("profileEditor.unsavedText")}</Text>,
      labels: { confirm: tr("profileEditor.discard"), cancel: tr("profiles.cancel") },
      confirmProps: { color: "red" },
      onConfirm: () => {
        if (profile) accept(profile);
        restartForm();
        setServerErrors([]);
      },
    });

  const onImport = async (file: File) => {
    const imported = await jsonTools?.readJsonFile(file, locale);
    if (!imported || !jsonText) return;
    modals.openConfirmModal({
      title: jsonText("import.replaceTitle"),
      children: <Text size="sm">{jsonText("import.replaceText")}</Text>,
      labels: { confirm: jsonText("import.replace"), cancel: tr("profiles.cancel") },
      onConfirm: () => {
        setContent(imported.content);
        restartForm();
        showReport(imported);
      },
    });
  };

  const onExport = async () => {
    if (!jsonTools) return;
    try {
      saveFile(await jsonTools.exportedFile(title || profile?.title || "", content));
    } catch {
      // The photo is asked of the api
      notifications.show({ color: "red", message: tr("profiles.errorGeneric") });
    }
  };

  const show = (view: "form" | "page", next: SectionId) => {
    setTarget(undefined);
    setSearchParams(
      { view, ...(next !== "basics" && { section: next }) },
      { replace: true },
    );
  };

  const showGuide = (step: GuideStep) => {
    setTarget(undefined);
    setSearchParams({ guide: step }, { replace: true });
  };

  /** Goes on with `open`, which drops the open JSON editors, after asking about their text. */
  const leaveJson = (open: () => void) => {
    if (!jsonDirty || !jsonText) return open();
    modals.openConfirmModal({
      title: jsonText("editor.leaveTitle"),
      children: <Text size="sm">{jsonText("editor.leaveText")}</Text>,
      labels: { confirm: jsonText("editor.leave"), cancel: jsonText("editor.stay") },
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
      // The page does not show it: it has no entries, or only blank ones
      openForm(next);
    }
  };

  /** Adds an entry to a section where the user is: on the page, or in the form. */
  const addTo = (id: SectionId) => {
    if (underReview) return;
    if (onPage && pageEditor.current?.addTo(id)) return show("page", id);
    leaveJson(() => {
      const next = openEntry(content, { path: [id] });
      setContent(next.content);
      show("form", id);
      window.scrollTo({ top: 0 });
      if (next.index !== undefined) setTarget([id, next.index]);
    });
  };

  /** Opens a step of the guide, ready to type into, and saves what the last one was given. */
  const goInGuide = (step: GuideStep) => {
    if (guide && guide !== "ready" && issues.some(({ path }) => sectionOfIssue(content, path) === guide)) {
      return explainRefusal();
    }
    leaveJson(() => {
      if (canSave && !busy && !shared && !sharing) void save(true);
      showGuide(step);
      window.scrollTo({ top: 0 });
      // An entry opened by a step that was skipped goes with it
      const left = withoutBlankEntries(content);
      if (step === "basics" || step === "ready" || hasSection(left, step)) return setContent(left);
      const opened = openEntry(left, { path: [step] });
      setContent(opened.content);
      if (opened.index !== undefined) setTarget([step, opened.index]);
    });
  };
  const latestGo = useRef(goInGuide);
  useLayoutEffect(() => {
    latestGo.current = goInGuide;
  });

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

  // It may have been shared only for reading since the list was loaded
  if (proposes && profile && profile.employeeAccess !== "EDIT") {
    return <Navigate to={`/profiles?print=${encodeURIComponent(id)}`} replace />;
  }

  if (!profile) {
    return <PageLoader />;
  }

  const sectionHasIssues = (sectionId: SectionId) =>
    issues.some((issue) => sectionOfIssue(content, issue.path) === sectionId);

  // The form leads through every section; on the page there is nothing to see of an empty one
  const steps = SECTION_IDS.filter(
    (id) => !onPage || id === "basics" || id === section || hasSection(content, id),
  );
  const position = steps.indexOf(section);
  const previous = steps[position - 1];
  const next = steps[position + 1];

  return (
    <Stack gap="md" maw={1200}>
      <PrintDialog
        opened={printOpened}
        source={printSource}
        onClose={closePrint}
        onShare={(anonymous) => share({ profileId: profile.id, unsaved: dirty, anonymous })}
        look={look}
        anonymousFirst
      />
      {nameDialog}
      {makingEmployee && (
        <EmployeeFromProfile
          profileId={profile.id}
          resume={{ name: content.basics?.name, email: content.basics?.email }}
          onClose={() => setMakingEmployee(false)}
          onDone={form.onAssigned}
          onTaken={() => void showStored()}
        />
      )}
      <SaveConflictDialog
        storedAt={conflict?.updatedAt}
        onLoad={loadStored}
        onOverwrite={overwriteStored}
        proposes={proposes}
        onClose={() => setConflict(undefined)}
      />
      <SaveSharedDialog
        opened={shared !== undefined}
        unknown={linksUnknown}
        onSave={() => shared && void store(shared.updatedAt)}
        onSaveAsNew={() => canStore && void saveAsNew()}
        onStopSharing={() => shared && void stopSharingAndSave(shared.updatedAt)}
        onClose={() => setShared(undefined)}
      />
      {/* In sight the title is a field, which is no heading to a screen reader */}
      <h1 className="sr-only">{title || tr("profiles.titleLabel")}</h1>
      {/* Toolbar: back, title, state, actions */}
      <Paper
        id={TOOLBAR_ID}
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
            <EditorNames
              form={form}
              titleInput={titleInput}
              titleMissing={titleMissing}
              fixed={proposes || underReview}
              hidesNoProject={proposes}
              ofCompany={manages}
              hasEmployees={hasEmployees}
              onMakeEmployee={manages && owns && !profile.employeeId ? () => setMakingEmployee(true) : undefined}
              saving={saving}
            />
            {/* An employee prints and shares only what the company has accepted */}
            {owns && (
              <>
                <ShareButton profileId={profile.id} unsaved={dirty} />
                <ActionIcon
                  variant="default"
                  size="lg"
                  onClick={downloadPdf}
                  disabled={jsonDirty || !look.chosen}
                  loading={printing}
                  aria-label={tr("resumeEditor.downloadPdf")}
                  hiddenFrom={DOWNLOAD_FROM}
                  className="shrink-0 pointer-coarse:size-10"
                >
                  <FileDown size={16} />
                </ActionIcon>
              </>
            )}
          </Group>
          <EditorActions
            state={dirty ? "unsaved" : !proposes ? "saved" : revision?.status === "PENDING" ? "sent" : undefined}
            proposes={proposes}
            jsonDirty={jsonDirty}
            issues={issues.length}
            saving={saving}
            onSave={busy || !dirty ? undefined : () => void save()}
            onSaveAsNew={owns ? () => void saveAsNew() : undefined}
            canStore={canStore}
            onDownload={owns ? downloadPdf : undefined}
            canDownload={!jsonDirty && look.chosen !== undefined}
            downloading={printing}
            onTailor={tailoring ? () => navigate(`/profiles/${profile.id}/tailor`) : undefined}
            onWriteLetter={tailoring && mayEdit ? () => navigate(`/profiles/${profile.id}/letter`) : undefined}
            onPrintAnonymous={owns && manages ? openPrint : undefined}
            onImport={onImport}
            onExport={() => void onExport()}
            onDiscard={dirty ? discard : undefined}
          />
        </Group>
      </Paper>

      {underReview && (
        <Alert color="blue" title={tr("company.reviewing.title")}>
          <Text size="sm">{tr("company.reviewing.text")}</Text>
          {dirty && <Text size="sm">{tr("company.reviewing.unsent")}</Text>}
        </Alert>
      )}
      {offered && !underReview && (
        <OfferedNotice
          offered={offered}
          unsaved={dirty}
          disabled={busy}
          onChanged={(next) => {
            setOffered(next);
            setProfile(recordOf(next));
          }}
          onOutdated={() => void reloadCopy()}
        />
      )}
      {proposes && !underReview && (
        <OwnRevisionNotice
          profileId={profile.id}
          revision={revision}
          disabled={busy || dirty}
          onWithdrawn={() => void reloadCopy()}
          onContinue={(refused) => {
            setContent(refused);
            restartForm();
          }}
        />
      )}
      {manages && profile.employeeId && <RevisionNotice profileId={profile.id} />}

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

      <ResumeFormProvider
        content={content}
        change={form.change}
        update={form.update}
        issues={issues}
        trackJsonDraft={trackJsonDraft}
        target={target}
        onReached={form.reached}
        replaced={formVersion}
      >
        {guide ? (
          <ProfileGuide
            step={guide}
            look={look}
            onGo={(step) => {
              // A tag or a date being typed belongs to the step
              finishTyping();
              latestGo.current(step);
            }}
            onAddMore={addTo}
            onEditPage={() => show("page", "basics")}
            onClose={() => openForm(guide === "ready" ? "basics" : guide)}
            onDownload={downloadPdf}
            downloading={printing}
            onShare={() => share({ profileId: profile.id, unsaved: dirty })}
          />
        ) : (
          <>
            <Group gap="xs">
              <SegmentedControl
                className="pointer-coarse:[&_label]:py-2"
                value={onPage ? "page" : "form"}
                onChange={(view) => leaveJson(() => show(view === "page" ? "page" : "form", section))}
                data={[
                  { value: "page", label: tr("profileEditor.view.page") },
                  { value: "form", label: tr("profileEditor.view.form") },
                ]}
                aria-label={tr("profileEditor.view.label")}
              />
              {onPage && (
                // A line of its own under the buttons until there is room beside them
                <Text size="sm" c="dimmed" className="order-last w-full lg:order-none lg:w-auto lg:px-2">
                  {tr("profileEditor.page.hint")}
                  {/* Fingers scroll the page instead */}
                  <span className="pointer-coarse:hidden"> {tr("profileEditor.page.dragHint")}</span>
                </Text>
              )}
              {/* On phones the two buttons of the page share one line: the space there is for the resume */}
              <Group gap="xs" ml="auto" className={onPage && hasExperience ? "max-md:w-full max-md:[&>button]:flex-1" : ""}>
                {owns && <PdfAllowance allowance={allowance} />}
                {proposes && <SkillLevelsButton size="xs" />}
                {manages && profile.employee && <SkillLevelsButton size="xs" employee={profile.employee} />}
                {hasExperience && <FromExperience into={content} onAdd={setContent} disabled={jsonDirty} />}
                {/* The look is of the company: who proposes changes of the text does not choose it */}
                {onPage && !proposes && look.chosen && (
                  <Button
                    variant="default"
                    size="xs"
                    leftSection={<LayoutTemplate size={14} />}
                    onClick={() => pageEditor.current?.openLook()}
                    disabled={underReview}
                    className="max-md:min-w-0 max-md:px-1.5 pointer-coarse:h-10"
                  >
                    {tr("profileEditor.page.template")}
                  </Button>
                )}
              </Group>
            </Group>

            <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
              <SectionNav
                content={content}
                section={section}
                hasIssues={sectionHasIssues}
                onSelect={selectSection}
                onAdd={addTo}
                previous={previous}
                next={next}
              />

              {onPage ? (
                <div className={`min-w-0 flex-1 ${underReview ? "opacity-60" : ""}`} inert={underReview}>
                  <SectionErrorBoundary>
                    <PageEditor
                      key={formVersion}
                      ref={pageEditor}
                      look={look}
                      arrangesSections={!proposes}
                      startAt={section}
                      onAddSection={addTo}
                    />
                  </SectionErrorBoundary>
                </div>
              ) : (
                /* The selected section */
                <Paper withBorder radius="lg" p={{ base: "md", sm: "lg" }} className={`min-w-0 flex-1 ${underReview ? "opacity-60" : ""}`} inert={underReview}>
                  <SectionForm key={`${section}-${formVersion}`} id={section} />
                  {next && (
                    <Group justify="flex-end" mt="lg">
                      <Button
                        variant="light"
                        rightSection={<ArrowRight size={16} />}
                        onClick={() => selectSection(next)}
                      >
                        {tr("profileEditor.sectionNav.next", {
                          section: tr(`profileEditor.sections.${next}.title`),
                        })}
                      </Button>
                    </Group>
                  )}
                </Paper>
              )}
            </div>
          </>
        )}
      </ResumeFormProvider>
    </Stack>
  );
}
