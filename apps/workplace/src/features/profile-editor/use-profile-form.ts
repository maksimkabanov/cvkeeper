import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { notifications } from "@mantine/notifications";
import { ProfileDataService, ProfileDraftsService } from "@repo/api-client";
import { useAuth } from "../../components/auth-guard";
import type { Assigned } from "../company/from-profiles/employee-from-profile";
import { recordOf, type OfferedProfile } from "../company/offered-profiles";
import { loadWorkingCopy, type OwnRevision } from "../company/working-copy";
import { statusOf } from "../profile-data/api";
import { useProfileT } from "../profile-data/i18n";
import { setAt } from "../profile-data/model/document";
import { keptDraft } from "../profile-data/model/draft";
import { linkProjects } from "../profile-data/model/employer-projects";
import { hasSubstance } from "../profile-data/model/entries";
import type { JsonResume, Path, ProfileData } from "../profile-data/model/types";
import { useDraft } from "../profile-data/use-draft";
import type { PrintChoice } from "../resumes/model/print-choice";
import { lookOfProfile } from "../resumes/model/profile-look";
import { snapshot } from "./snapshot";

export type ProfileForm = ReturnType<typeof useProfileForm>;

/**
 * What is being changed in the editor: the profile as it is stored, the fields on the screen and the draft of them kept
 * in the browser. `offers`: a new profile the user offers their company; `proposes`: a copy that waits for the company.
 */
export function useProfileForm({ id, offers, proposes }: { id: string; offers: boolean; proposes: boolean }) {
  const { tr } = useProfileT();
  const { accountId } = useAuth();
  const [offered, setOffered] = useState<OfferedProfile>();
  const [revision, setRevision] = useState<OwnRevision | null>(null);
  /** Whether it opens on the page: a blank one has nothing to click, so an empty profile starts with the form. */
  const [startsOnPage, setStartsOnPage] = useState(true);
  const [profile, setProfile] = useState<ProfileData>();
  const [loadError, setLoadError] = useState<"notFound" | "failed">();
  const [title, setTitle] = useState("");
  const [project, setProject] = useState("");
  /** Whose resume it is, in a company. */
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [content, setContent] = useState<JsonResume>({});
  /** What it looks like, saved with it; undefined until a look is chosen or saved. */
  const [ownLook, setOwnLook] = useState<PrintChoice>();
  const [saved, setSaved] = useState("");
  /** Version that changes brought back from a draft were made to, while there are any. */
  const [draftOf, setDraftOf] = useState<string>();
  /** Changes when `content` is replaced as a whole, to start the form over. */
  const [formVersion, setFormVersion] = useState(0);
  /** Where the form puts the cursor: in an entry just added from the menu of sections, or in a field to fix. */
  const [target, setTarget] = useState<Path>();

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

  const changed = profile !== undefined && snapshot(title, project, employeeId, content, ownLook) !== saved;

  // Undone, or saved before a reload without waiting for the answer: what comes next is made to the stored version
  if (draftOf !== undefined && profile && !changed) setDraftOf(undefined);
  /** The version the changes are made to: the api refuses to save them over a newer one. */
  const version = draftOf ?? profile?.updatedAt;
  const draft = useMemo(() => {
    if (version === undefined) return undefined;
    return changed ? { accountId, profileId: id, updatedAt: version, title, project, employeeId, content, look: ownLook } : null;
  }, [version, changed, accountId, id, title, project, employeeId, content, ownLook]);
  useDraft(draft);

  /**
   * The profile has an employee now, which was saved at once. The form goes on with the new version, unless somebody has
   * changed more than that: then the next save tells of the conflict, as always.
   */
  const onAssigned = ({ employee, before, updatedAt }: Assigned) => {
    setEmployeeId(employee.id);
    if (before !== profile?.updatedAt) return;
    setProfile({ ...profile, employeeId: employee.id, employee, updatedAt });
    // Changes brought back that were made to an older version stay so
    setDraftOf((current) => (current === before ? updatedAt : current));
    setSaved((current) => JSON.stringify({ ...(JSON.parse(current) as object), employeeId: employee.id }));
  };

  return {
    offered,
    setOffered,
    revision,
    setRevision,
    startsOnPage,
    profile,
    setProfile,
    loadError,
    setLoadError,
    title,
    setTitle,
    project,
    setProject,
    employeeId,
    setEmployeeId,
    content,
    setContent,
    ownLook,
    setOwnLook,
    setSaved,
    setDraftOf,
    formVersion,
    target,
    setTarget,
    changed,
    version,
    accept,
    loadRecord,
    change,
    update,
    restartForm,
    reached,
    onAssigned,
  };
}
