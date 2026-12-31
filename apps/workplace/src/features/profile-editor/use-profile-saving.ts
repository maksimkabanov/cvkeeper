import { useState } from "react";
import { flushSync } from "react-dom";
import { useNavigate, useSearchParams } from "react-router";
import { notifications } from "@mantine/notifications";
import { ProfileDataService } from "@repo/api-client";
import { recordOf, saveOffered } from "../company/offered-profiles";
import { propose } from "../company/working-copy";
import { useNameLimit } from "../name-limit/name-limit-context";
import { usePlanOffer } from "../plans/offer-context";
import { preferenceOf } from "../preferences/preferences";
import { codeOf, nameLimitOf, profileLimitOf, statusOf, validationMessages } from "../profile-data/api";
import { useNameDialog } from "../profile-data/components/name-dialog";
import { useProfileT } from "../profile-data/i18n";
import { cleanResume, sameJson } from "../profile-data/model/document";
import { holdsPhoto, withStoredPhoto } from "../profile-data/model/stored-photo";
import type { JsonResume, ProfileData } from "../profile-data/model/types";
import { withPhotoItself } from "../profile-data/photo-itself";
import { useLinkChanges } from "../resume-links/links-queries";
import { sharedProfiles } from "../resume-links/shared-profiles";
import { lookKey, lookOfProfile, type ProfileLook } from "../resumes/model/profile-look";
import { snapshot, toStore } from "./snapshot";
import type { ProfileForm } from "./use-profile-form";

/** Saves what is in the form, with the questions this may need: about a newer version, open links and the name of a copy. */
export function useProfileSaving({
  id,
  form,
  offers,
  proposes,
  owns,
  manages,
  lookToSave,
  onUnderReview,
}: {
  id: string;
  form: ProfileForm;
  offers: boolean;
  proposes: boolean;
  owns: boolean;
  manages: boolean;
  lookToSave: () => ProfileLook | undefined;
  /** The save was refused, as a manager has begun to look at the text. */
  onUnderReview: () => Promise<void>;
}) {
  const { tr } = useProfileT();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { offerPlans } = usePlanOffer();
  const { tellNameLimit } = useNameLimit();
  const { reload: reloadLinks } = useLinkChanges();
  const { ask: askNames, dialog: nameDialog } = useNameDialog();
  const { profile, setProfile, title, setTitle, project, setProject, employeeId, content, setContent } = form;
  const { ownLook, setOwnLook, setSaved, setDraftOf, setOffered, setRevision, accept, loadRecord, restartForm } = form;
  const [saving, setSaving] = useState(false);
  /** The dialog of "save as new" is open: the shortcut must not save over this profile. */
  const [savingAsNew, setSavingAsNew] = useState(false);
  /** The stored version to save over, while the user decides about the readers of a profile that is shared, or may be. */
  const [shared, setShared] = useState<ProfileData>();
  /** Nobody could tell whether `shared` is. Stays while the question closes, so its text does not change on the way. */
  const [linksUnknown, setLinksUnknown] = useState(false);
  /** The stored record a refused save did not know about, while the user decides. */
  const [conflict, setConflict] = useState<ProfileData>();
  const [serverErrors, setServerErrors] = useState<string[]>([]);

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
      const stored = record.content as JsonResume;
      const kept = withStoredPhoto(sent.content, sent.content, stored);
      setSaved(snapshot(sent.title, sent.project, employeeId, kept, savedLook));
      setOwnLook((current) => (current === ownLook ? savedLook : current));
      setDraftOf(undefined);
      // What was typed while the request ran stays, as an unsaved change
      setTitle((current) => (current === title ? sent.title : current));
      setProject((current) => (current === project ? sent.project : current));
      // So does an entry just opened, which has nothing to save yet
      const allSent = sameJson(sent.content, cleanResume(content));
      setContent((current) =>
        current === content && allSent ? kept : withStoredPhoto(current, sent.content, stored),
      );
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
        await onUnderReview().catch(() => undefined);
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
            content: holdsPhoto(sent.content) ? await withPhotoItself(stored.content).catch(() => null) : stored.content,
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

  /** Saves the form over `base`, `quiet` when nobody pressed "Save", after asking when readers of the profile would see the change. */
  const saveOver = async (base: ProfileData, quiet = false) => {
    // The title and the project are private notes, and whose resume it is stays in the company: readers do not see them
    const changed = !sameJson(toStore(base.content as JsonResume), toStore(content));
    const restyled = lookKey(lookOfProfile(base)) !== lookKey(lookToSave());
    if ((changed || restyled) && owns && preferenceOf("warnAboutReaders")) {
      setSaving(true);
      const found = await sharedProfiles([base.id]);
      setSaving(false);
      if (found === "signedOut") return;
      // A link with a look of its own keeps it
      const seen = found?.some(({ opens, showsLook }) => (changed ? opens : showsLook)) ?? true;
      if (seen) {
        setLinksUnknown(found === undefined);
        return setShared(base);
      }
    }
    await store(base.updatedAt, { quiet });
  };

  /** Deletes the links with the save: both or neither, as deleted links never come back. */
  const stopSharingAndSave = async (updatedAt: string) => {
    if (await store(updatedAt, { closeLinks: true })) reloadLinks();
  };

  /** Saves the form as another profile and opens it; the stored version of this one stays as it was. */
  const saveAsNew = async () => {
    if (!profile) return;
    let createdId: string | undefined;
    setSavingAsNew(true);
    await askNames({
      heading: tr("profileEditor.saveAsNew"),
      confirm: tr("profiles.create"),
      title: title.trim() || profile.title,
      newFor: employeeId ?? null,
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

  return {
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
  };
}
