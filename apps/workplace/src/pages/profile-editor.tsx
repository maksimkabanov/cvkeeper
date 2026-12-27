import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Center,
  Group,
  List,
  Loader,
  Menu,
  Paper,
  SegmentedControl,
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
  CopyPlus,
  EyeOff,
  FileDown,
  Mail,
  MoreHorizontal,
  RotateCcw,
  Save,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { ProfileDataService, ProfileDraftsService } from "@repo/api-client";
import { PickFile } from "../components/pick-file";
import { useSaveFile } from "../features/downloads/save-file-context";
import { SectionErrorBoundary } from "../features/error-reports/section-error-boundary";
import { PageEditor, type PageEditorHandle } from "../features/page-editor/components/page-editor";
import { TOOLBAR_ID } from "../features/page-editor/toolbar-height";
import { EmployeeSelect } from "../features/company/employee-select";
import { EmployeeFromProfile, type Assigned } from "../features/company/from-profiles/employee-from-profile";
import { RevisionNotice } from "../features/company/revision-notice";
import { OfferedNotice } from "../features/company/offered-notice";
import { type OfferedProfile, recordOf, saveOffered } from "../features/company/offered-profiles";
import { OwnRevisionNotice } from "../features/company/own-revision-notice";
import { loadWorkingCopy, propose, type OwnRevision } from "../features/company/working-copy";
import { useAsking } from "../features/waiting/use-asking";
import { useCompany } from "../features/company/use-company";
import { usePageTitle } from "../features/page-title/use-page-title";
import {
  codeOf,
  nameLimitOf,
  profileLimitOf,
  statusOf,
  validationMessages,
} from "../features/profile-data/api";
import { finishTyping } from "../features/profile-data/components/finish-typing";
import { useNameDialog } from "../features/profile-data/components/name-dialog";
import { SaveConflictDialog } from "../features/profile-data/components/save-conflict-dialog";
import { useAuth } from "../components/auth-guard";
import { useNameLimit } from "../features/name-limit/name-limit-context";
import { usePlanOffer } from "../features/plans/offer-context";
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
import { cleanResume, sameJson, setAt } from "../features/profile-data/model/document";
import {
  linkProjects,
  sectionOfIssue,
} from "../features/profile-data/model/employer-projects";
import { hasSection, hasSubstance, openEntry, withoutBlankEntries } from "../features/profile-data/model/entries";
import { keptDraft } from "../features/profile-data/model/draft";
import { freeTitle } from "../features/profile-data/model/names";
import { projectSchema, titleSchema } from "../features/profile-data/model/schema";
import { useJsonTools } from "../features/profile-json/use-json-tools";
import {
  parsePath,
  type JsonResume,
  type Path,
  type ProfileData,
} from "../features/profile-data/model/types";
import { useDraft } from "../features/profile-data/use-draft";
import { validateResume } from "../features/profile-data/model/validate";
import { preferenceOf } from "../features/preferences/preferences";
import { SaveSharedDialog } from "../features/resume-links/components/save-shared-dialog";
import { ShareButton } from "../features/resume-links/components/share-button";
import { openLinksOf } from "../features/resume-links/api";
import { useResumeLinks } from "../features/resume-links/links-context";
import { PdfAllowance } from "../features/resumes/components/pdf-allowance";
import { PrintDialog } from "../features/resumes/components/print-dialog";
import { usePdfDownload } from "../features/resumes/components/use-pdf-download";
import { useProfileLook } from "../features/resumes/components/use-template-choice";
import { profilePdfName } from "../features/resumes/model/file-name";
import type { PrintChoice } from "../features/resumes/model/print-choice";
import { lookKey, lookOfProfile, type ProfileLook } from "../features/resumes/model/profile-look";
import { useTailoringEnabled } from "../features/tailoring/use-tailoring-enabled";
import { useUnsavedChanges } from "../features/unsaved/use-unsaved-changes";

/** How soon an employee sees a review begin or end. */
const REVIEW_POLL_MS = 20_000;

/** The document as it is saved and printed. */
const toStore = (content: JsonResume) => withoutBlankEntries(cleanResume(content));

/** What would be saved: compared with the last save to tell unsaved changes. */
const snapshot = (
  title: string,
  project: string,
  employeeId: string | null,
  content: JsonResume,
  look: PrintChoice | undefined,
) =>
  JSON.stringify({
    title: title.trim(),
    project: project.trim(),
    employeeId,
    content: toStore(content),
    look: lookKey(look),
  });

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
  const { accountId } = useAuth();
  const { saveFile } = useSaveFile();
  const navigate = useNavigate();
  const jsonTools = useJsonTools();
  const jsonText = jsonTools?.jsonTexts(locale);
  const showReport = useImportReport();
  const { offerPlans } = usePlanOffer();
  const { tellNameLimit } = useNameLimit();
  const { share, sharing, latestLinks, reload: reloadLinks } = useResumeLinks();
  const { ask: askNames, dialog: nameDialog } = useNameDialog();
  const company = useCompany();
  const { mayEdit } = company;
  // One who offers a profile decides on nothing of the company in it
  const manages = company.manages && !offers;
  const employees = offers ? undefined : company.employees;
  /** An employee edits a copy: what they save waits for the company, and the profile stays as it is. */
  const proposes = !mayEdit && !offers;
  /** It is the user's own to print, share and copy. */
  const owns = !proposes && !offers;
  const [offered, setOffered] = useState<OfferedProfile>();
  const [revision, setRevision] = useState<OwnRevision | null>(null);
  /** A manager has on the screen what the user sent: it stays as it is until they decide or leave. */
  const underReview = Boolean((offers ? offered : proposes ? revision : undefined)?.reviewedUntil);
  const tailoring = useTailoringEnabled(offers ? undefined : id);
  const [searchParams, setSearchParams] = useSearchParams();
  const section: SectionId = isSection(searchParams.get("section"))
    ? (searchParams.get("section") as SectionId)
    : "basics";
  /** Whether it opens on the page: a blank one has nothing to click, so an empty profile starts with the form. */
  const [startsOnPage, setStartsOnPage] = useState(true);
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

  const [profile, setProfile] = useState<ProfileData>();
  const [loadError, setLoadError] = useState<"notFound" | "failed">();
  const [title, setTitle] = useState("");
  usePageTitle(title);
  const [project, setProject] = useState("");
  /** Whose resume it is, in a company. */
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [content, setContent] = useState<JsonResume>({});
  /** What it looks like, saved with it; undefined until a look is chosen or saved. */
  const [ownLook, setOwnLook] = useState<PrintChoice>();
  const look = useProfileLook(ownLook, (next) => {
    // A profile offered to a company has none yet
    if (!offers) setOwnLook(next);
  });
  const { printing, allowance, download } = usePdfDownload();
  /** The PDF is asked for: it is made of the text once what was being typed is in it. */
  const [pdfWanted, setPdfWanted] = useState(false);
  const [saved, setSaved] = useState("");
  /** Version that changes brought back from a draft were made to, while there are any. */
  const [draftOf, setDraftOf] = useState<string>();
  const [saving, setSaving] = useState(false);
  /** The dialog of "save as new" is open: the shortcut must not save over this profile. */
  const [savingAsNew, setSavingAsNew] = useState(false);
  /** The window that makes an employee of whom the resume names is open: a save meanwhile would meet the link it makes. */
  const [makingEmployee, setMakingEmployee] = useState(false);
  /** The stored version to save over, while the user decides about the readers of a shared profile. */
  const [shared, setShared] = useState<ProfileData>();
  /** The stored record a refused save did not know about, while the user decides. */
  const [conflict, setConflict] = useState<ProfileData>();
  /** Open JSON editors with text not put into `content` yet. */
  const [jsonDrafts, setJsonDrafts] = useState(0);
  /** Changes when `content` is replaced as a whole, to start the form over. */
  const [formVersion, setFormVersion] = useState(0);
  /** Where the form puts the cursor: in an entry just added from the menu of sections, or in a field to fix. */
  const [target, setTarget] = useState<Path>();
  const titleInput = useRef<HTMLInputElement>(null);
  const [serverErrors, setServerErrors] = useState<string[]>([]);

  /** The profile is loaded once, not again when the language changes. */
  const latestTr = useRef(tr);
  useEffect(() => {
    latestTr.current = tr;
  });

  const accept = useCallback((record: ProfileData) => {
    // Records saved before projects were linked get their links here
    const recordContent = linkProjects(record.content as JsonResume).content;
    setProfile({ ...record, content: recordContent });
    setTitle(record.title);
    setProject(record.project);
    setEmployeeId(record.employeeId ?? null);
    setContent(recordContent);
    const recordLook = lookOfProfile(record);
    setOwnLook(recordLook);
    setSaved(snapshot(record.title, record.project, record.employeeId ?? null, recordContent, recordLook));
  }, []);

  /** The record as this user goes on with it. */
  const loadRecord = useCallback(async () => {
    if (offers) {
      const found = await ProfileDraftsService.profileDraftsControllerFind(id);
      setOffered(found);
      return recordOf(found);
    }
    if (!proposes) return ProfileDataService.profileDataControllerFindOne(id);
    const copy = await loadWorkingCopy(id);
    setRevision(copy.revision);
    return copy.record;
  }, [id, proposes, offers]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const record = await loadRecord();
        if (cancelled) return;
        accept(record);
        const draft = keptDraft(accountId, id);
        setStartsOnPage(hasSubstance(draft?.content ?? (record.content as JsonResume)));
        if (!draft) return;
        setTitle(draft.title);
        setProject(draft.project);
        const ofRecord = record.employeeId ?? null;
        const ofDraft = draft.employeeId === undefined ? ofRecord : draft.employeeId;
        setEmployeeId(ofDraft);
        setContent(draft.content);
        const recordLook = lookOfProfile(record);
        const ofDraftLook = draft.look ?? recordLook;
        setOwnLook(ofDraftLook);
        setDraftOf(draft.updatedAt);
        const stored = snapshot(record.title, record.project, ofRecord, record.content as JsonResume, recordLook);
        if (snapshot(draft.title, draft.project, ofDraft, draft.content, ofDraftLook) === stored) return;
        notifications.show({ color: "blue", message: latestTr.current("profileEditor.draftRestored") });
      } catch (error) {
        if (!cancelled) setLoadError(statusOf(error) === 404 ? "notFound" : "failed");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, accountId, accept, loadRecord]);

  const change = useCallback((path: Path, value: unknown) => {
    setContent((current) => setAt(current, path, value));
  }, []);

  const update = useCallback((edit: (content: JsonResume) => JsonResume) => {
    setContent((current) => edit(current));
  }, []);

  const restartForm = () => {
    setFormVersion((version) => version + 1);
    setTarget(undefined);
  };

  const reached = useCallback(() => setTarget(undefined), []);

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

  const issues = useMemo(() => validateResume(content), [content]);
  const titleTooLong = title.length > (titleSchema.maxLength ?? Infinity);
  const titleMissing = title.trim() === "";
  const jsonDirty = jsonDrafts > 0;
  const changed = profile !== undefined && snapshot(title, project, employeeId, content, ownLook) !== saved;
  const dirty = changed || (profile !== undefined && jsonDirty);
  const canStore = !underReview && !jsonDirty && issues.length === 0 && !saving && !savingAsNew && !makingEmployee && !conflict;
  const canSave = dirty && canStore && !titleMissing && !titleTooLong;

  useUnsavedChanges(dirty);

  // Undone, or saved before a reload without waiting for the answer: what comes next is made to the stored version
  if (draftOf !== undefined && profile && !changed) setDraftOf(undefined);
  /** The version the changes are made to: the api refuses to save them over a newer one. */
  const version = draftOf ?? profile?.updatedAt;
  const draft = useMemo(() => {
    if (version === undefined) return undefined;
    return changed ? { accountId, profileId: id, updatedAt: version, title, project, employeeId, content, look: ownLook } : null;
  }, [version, changed, accountId, id, title, project, employeeId, content, ownLook]);
  useDraft(draft);

  /** The look to save, as the page shows it: also of a profile that has none, or it would change with the next choice for another one. */
  const lookToSave = (): ProfileLook | undefined => (owns ? look.chosen?.request : undefined);

  /**
   * Saves the form over the version `updatedAt`; a newer stored one opens the conflict dialog. `closeLinks` deletes the
   * links in the same change, or readers would see it. Tells whether it is saved.
   */
  const store = async (updatedAt: string, { closeLinks = false, quiet = false } = {}): Promise<boolean> => {
    if (!profile) return false;
    const sent = {
      title: title.trim(),
      project: project.trim(),
      content: toStore(content),
      ...(manages && { employeeId }),
    };
    const sentLook = lookToSave();
    const done = (record: ProfileData) => {
      setProfile(record);
      const savedLook = sentLook ?? ownLook;
      setSaved(snapshot(sent.title, sent.project, employeeId, sent.content, savedLook));
      setOwnLook((current) => (current === ownLook ? savedLook : current));
      setDraftOf(undefined);
      // What was typed while the request ran stays, as an unsaved change
      setTitle((current) => (current === title ? sent.title : current));
      setProject((current) => (current === project ? sent.project : current));
      // So does an entry just opened, which has nothing to save yet
      const allSent = sameJson(sent.content, cleanResume(content));
      setContent((current) => (current === content && allSent ? sent.content : current));
      if (!quiet) {
        notifications.show({ color: "green", message: tr(proposes ? "company.propose.sent" : "profileEditor.saved") });
      }
      return true;
    };
    setSaving(true);
    setServerErrors([]);
    try {
      if (offers) {
        const stored = await saveOffered(id, sent, updatedAt);
        setOffered(stored);
        return done(recordOf(stored));
      }
      if (proposes) {
        const copy = await propose(profile, sent.content, updatedAt);
        setRevision(copy.revision);
        return done(copy.record);
      }
      return done(
        await ProfileDataService.profileDataControllerUpdate(profile.id, {
          ...sent,
          look: sentLook,
          updatedAt,
          ...(closeLinks && { closeLinks }),
        }),
      );
    } catch (error) {
      if (codeOf(error) === "UNDER_REVIEW") {
        await checkReview().catch(() => undefined);
        notifications.show({ color: "yellow", message: tr("company.reviewing.title") });
        return false;
      }
      const stored =
        statusOf(error) === 409
          ? await loadRecord().catch(() => undefined)
          : undefined;
      // The stored text may be this very one: an earlier save whose answer got lost
      if (
        stored &&
        sameJson(
          {
            title: stored.title,
            project: stored.project,
            content: stored.content,
            ...(manages && { employeeId: stored.employeeId ?? null }),
          },
          sent,
        ) &&
        (!sentLook || lookKey(lookOfProfile(stored)) === lookKey(sentLook))
      ) {
        // Saved before, but its links may still be open
        if (closeLinks) return await store(stored.updatedAt, { closeLinks });
        return done(stored);
      }
      if (stored) {
        setConflict(stored);
        return false;
      }
      if (offers && statusOf(error) === 404) {
        notifications.show({ color: "yellow", message: tr("company.offered.gone") });
        return false;
      }
      const names = nameLimitOf(error);
      if (names !== undefined) {
        tellNameLimit(names, "save");
        return false;
      }
      const messages = validationMessages(error);
      setServerErrors(messages);
      if (messages.length === 0) {
        notifications.show({ color: "red", message: tr("profileEditor.saveFailed") });
      }
      return false;
    } finally {
      setSaving(false);
    }
  };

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
  /**
   * The profile has an employee now, which was saved at once. The form goes on with the new version, unless somebody has
   * changed more than that: then the next save tells of the conflict, as always.
   */
  const onAssigned = ({ employee, before, updatedAt }: Assigned) => {
    setEmployeeId(employee.id);
    if (before !== profile?.updatedAt) return;
    setProfile({ ...profile, employeeId: employee.id, updatedAt });
    // Changes brought back that were made to an older version stay so
    setDraftOf((current) => (current === before ? updatedAt : current));
    setSaved((current) => JSON.stringify({ ...(JSON.parse(current) as object), employeeId: employee.id }));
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

  /** Saves the form over `base`, `quiet` when nobody pressed "Save", after asking when readers of the profile would see the change. */
  const saveOver = async (base: ProfileData, quiet = false) => {
    // The title and the project are private notes, and whose resume it is stays in the company: readers do not see them
    const changed = !sameJson(toStore(base.content as JsonResume), toStore(content));
    const restyled = lookKey(lookOfProfile(base)) !== lookKey(lookToSave());
    if ((changed || restyled) && owns && preferenceOf("warnAboutReaders")) {
      setSaving(true);
      const links = openLinksOf(await latestLinks(), base.id);
      setSaving(false);
      // A link with a look of its own keeps it
      if (links.some(({ followsProfile }) => changed || followsProfile)) return setShared(base);
    }
    await store(base.updatedAt, { quiet });
  };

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

  // The page of templates leads here with one: it is shown as any other choice, to be saved
  const template = searchParams.get("template");
  const loaded = profile !== undefined;
  const { chooseTemplate } = look;
  const latestChoose = useRef(chooseTemplate);
  useLayoutEffect(() => {
    latestChoose.current = chooseTemplate;
  });
  useEffect(() => {
    if (!template || !loaded) return;
    if (owns) latestChoose.current(template);
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete("template");
        return next;
      },
      { replace: true },
    );
  }, [template, loaded, owns, setSearchParams]);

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

  /** Deletes the links with the save: both or neither, as deleted links never come back. */
  const stopSharingAndSave = async (updatedAt: string) => {
    if (await store(updatedAt, { closeLinks: true })) reloadLinks();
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
      employeeId,
      submit: async (names) => {
        try {
          const created = await ProfileDataService.profileDataControllerCreate({
            ...names,
            content: toStore(content),
            look: lookToSave(),
          });
          createdId = created.id;
          return undefined;
        } catch (error) {
          const nameLimit = nameLimitOf(error);
          if (nameLimit !== undefined) return tellNameLimit(nameLimit, "save");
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
    flushSync(() => setSaved(snapshot(title, project, employeeId, content, ownLook)));
    notifications.show({ color: "green", message: tr("profileEditor.savedAsNew") });
    navigate({ pathname: `/profiles/${createdId}`, search: searchParams.toString() });
  };

  const loadStored = () => {
    if (!conflict) return;
    accept(conflict);
    restartForm();
    setConflict(undefined);
  };

  const overwriteStored = () => {
    if (!conflict) return;
    setConflict(undefined);
    // The version the dialog showed: one saved after it is a conflict again
    void saveOver(conflict);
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
    if (jsonTools) saveFile(await jsonTools.exportedFile(title || profile?.title || "", content));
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
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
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
          onDone={onAssigned}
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
        onSave={() => shared && void store(shared.updatedAt)}
        onSaveAsNew={() => void saveAsNew()}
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
            {/* Side by side from `lg`: the section column sticks right under this toolbar */}
            <div className="flex min-w-0 flex-1 flex-col lg:flex-row lg:items-center lg:gap-3">
              <TextInput
                ref={titleInput}
                value={title}
                onChange={(event) => setTitle(event.currentTarget.value)}
                maxLength={titleSchema.maxLength}
                variant="unstyled"
                size="lg"
                fw={600}
                placeholder={tr("profiles.titleLabel")}
                error={titleMissing ? tr("profileEditor.titleRequired") : undefined}
                aria-label={tr("profiles.titleLabel")}
                readOnly={proposes || underReview}
                className="lg:min-w-0 lg:flex-1"
                // The toolbar stays on the screen: no more of it than the text needs
                styles={{ input: { height: 32, minHeight: 32 } }}
              />
              <div className={manages ? "flex gap-2 lg:contents" : "contents"}>
                <TextInput
                  // The names are of the company; an empty one says nothing to who cannot change it
                  display={proposes && !project ? "none" : undefined}
                  readOnly={proposes || underReview}
                  value={project}
                  onChange={(event) => setProject(event.currentTarget.value)}
                  maxLength={projectSchema.maxLength}
                  variant="unstyled"
                  placeholder={tr(manages ? "company.client.label" : "profiles.projectLabel")}
                  aria-label={tr(manages ? "company.client.label" : "profiles.projectLabel")}
                  className={manages ? "min-w-0 flex-1" : "lg:min-w-0 lg:flex-1"}
                  styles={{ input: { height: 26, minHeight: 26, color: "var(--mantine-color-dimmed)" } }}
                />
                {Boolean(employees?.items.length) && (
                  <EmployeeSelect
                    value={employeeId}
                    onChange={setEmployeeId}
                    variant="unstyled"
                    aria-label={tr("company.employee")}
                    // The name needs the room of the usual arrow
                    rightSection={<ChevronDown size={14} />}
                    rightSectionWidth={18}
                    className="min-w-0 flex-1"
                    styles={{
                      input: { height: 26, minHeight: 26, paddingRight: 20, color: "var(--mantine-color-dimmed)" },
                    }}
                  />
                )}
                {manages && owns && employees && employeeId === null && !profile.employeeId && (
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    onClick={() => setMakingEmployee(true)}
                    disabled={saving}
                    aria-label={tr("company.fromProfile.title")}
                    title={tr("company.fromProfile.title")}
                    className="shrink-0 self-center pointer-coarse:size-10"
                  >
                    <UserPlus size={16} />
                  </ActionIcon>
                )}
              </div>
            </div>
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
                  hiddenFrom="sm"
                >
                  <FileDown size={16} />
                </ActionIcon>
              </>
            )}
          </Group>
          <Group gap={6} wrap="nowrap" ml="auto" className="min-w-0 max-w-full">
            {dirty ? (
              <Badge color="orange" variant="light" className="min-w-0 shrink">
                {tr("profileEditor.unsaved")}
              </Badge>
            ) : (
              // Nothing to say of a copy the employee has not touched
              (!proposes || revision?.status === "PENDING") && (
                <Badge color="green" variant="light" className="min-w-0 shrink">
                  {tr(proposes ? "company.propose.state" : "profileEditor.allSaved")}
                </Badge>
              )
            )}
            {/* Around the menu: a closed menu takes its items away, and the file chosen after that would be lost */}
            <PickFile onPick={onImport} accept={jsonTools?.JSON_FILES ?? ""}>
              {({ onClick: pickJson }) => (
                <Menu position="bottom-end" shadow="md">
                  <Menu.Target>
                    <ActionIcon variant="default" size="lg" aria-label={tr("profiles.actions")}>
                      <MoreHorizontal size={16} />
                    </ActionIcon>
                  </Menu.Target>
                  <Menu.Dropdown>
                    {tailoring && (
                      <Menu.Item
                        leftSection={<Sparkles size={14} />}
                        onClick={() => navigate(`/profiles/${profile.id}/tailor`)}
                      >
                        {tr("tailor.title")}
                      </Menu.Item>
                    )}
                    {tailoring && mayEdit && (
                      <Menu.Item leftSection={<Mail size={14} />} onClick={() => navigate(`/profiles/${profile.id}/letter`)}>
                        {tr("letter.title")}
                      </Menu.Item>
                    )}
                    {owns && manages && (
                      <Menu.Item leftSection={<EyeOff size={14} />} onClick={openPrint} disabled={jsonDirty}>
                        {tr("company.anonymous.open")}
                      </Menu.Item>
                    )}
                    {jsonTools && (
                      <>
                        <jsonTools.ImportItem onClick={pickJson} />
                        <jsonTools.ExportItem onClick={() => void onExport()} />
                      </>
                    )}
                    <Menu.Item leftSection={<RotateCcw size={14} />} onClick={discard} disabled={!dirty}>
                      {tr("profileEditor.discard")}
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              )}
            </PickFile>
            {owns && (
              <Tooltip label={jsonText?.("editor.finishFirst")} disabled={!jsonDirty}>
                <Button
                  variant="default"
                  size="sm"
                  leftSection={<FileDown size={15} />}
                  onClick={downloadPdf}
                  disabled={jsonDirty || !look.chosen}
                  loading={printing}
                  visibleFrom="sm"
                >
                  {tr("resumeEditor.downloadPdf")}
                </Button>
              </Tooltip>
            )}
            <Group gap={1} wrap="nowrap" className="shrink-0">
              <Tooltip
                label={
                  jsonDirty
                    ? jsonText?.("editor.finishFirst")
                    : issues.length > 0
                      ? tr("profileEditor.fixIssues", { count: issues.length })
                      : "⌘/Ctrl + S"
                }
              >
                <Button
                  size="sm"
                  leftSection={<Save size={15} />}
                  onClick={() => void save()}
                  disabled={!dirty || busy}
                  loading={saving}
                  // No icon on phones: the row has to fit in the toolbar (Mantine's `sm` is Tailwind's `md`)
                  className={`${owns ? "rounded-r-none" : ""} max-md:[&_[data-position=left]]:hidden`}
                >
                  {tr(proposes ? "company.propose.send" : "profiles.save")}
                </Button>
              </Tooltip>
              {owns && <Menu position="bottom-end" shadow="md">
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
              </Menu>}
            </Group>
          </Group>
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
        change={change}
        update={update}
        issues={issues}
        trackJsonDraft={trackJsonDraft}
        target={target}
        onReached={reached}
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
            <Group justify="space-between" gap="xs">
              <SegmentedControl
                value={onPage ? "page" : "form"}
                onChange={(view) => leaveJson(() => show(view === "page" ? "page" : "form", section))}
                data={[
                  { value: "page", label: tr("profileEditor.view.page") },
                  { value: "form", label: tr("profileEditor.view.form") },
                ]}
                aria-label={tr("profileEditor.view.label")}
              />
              {owns && <PdfAllowance allowance={allowance} />}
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
                    <PageEditor key={formVersion} ref={pageEditor} look={look} fixedLook={proposes} startAt={section} onAddSection={addTo} />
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
