import { useState } from "react";
import { Alert, Stack, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { ProfileDataService } from "@repo/api-client";
import type { Assigned } from "../company/from-profiles/employee-from-profile";
import type { Sharing } from "../company/share-with-employee";
import { useCompany } from "../company/use-company";
import { useSaveFile } from "../downloads/save-file-context";
import { statusOf } from "../profile-data/api";
import { useNameDialog } from "../profile-data/components/name-dialog";
import { useArrangedProfiles } from "../profile-data/components/use-arranged-profiles";
import { useProfileT } from "../profile-data/i18n";
import { groupKeyOf } from "../profile-data/model/arrange";
import { freeTitle, profileHeading } from "../profile-data/model/names";
import { summaryOf } from "../profile-data/model/summary";
import { useJsonTools } from "../profile-json/use-json-tools";
import type { JsonResume, ProfileDataSummary } from "../profile-data/model/types";
import { useResumeLinks } from "../resume-links/links-context";
import { sharedProfiles } from "../resume-links/shared-profiles";

type AskNames = ReturnType<typeof useNameDialog>["ask"];

/** What the menu of a card does with its profile. */
export function useProfileActions({
  list,
  group,
  employeeId: shownOf,
  askNames,
  titlesOf,
  failToAdd,
  onFail: fail,
}: {
  list: ReturnType<typeof useArrangedProfiles>["list"];
  group: ReturnType<typeof useArrangedProfiles>["arrangement"]["group"];
  /** The employee whose profiles the list shows. */
  employeeId: string | undefined;
  askNames: AskNames;
  titlesOf: (employeeId: string | undefined) => string[];
  failToAdd: (error: unknown) => string;
  onFail: () => void;
}) {
  const { tr } = useProfileT();
  const { saveFile } = useSaveFile();
  const { manages } = useCompany();
  const jsonTools = useJsonTools();
  const { reload: reloadLinks } = useResumeLinks();

  /**
   * Shows a changed or a new profile. One that goes to another group may belong
   * to a page that is not loaded, and the last group here would look whole: the
   * list is loaded anew then.
   */
  const updateList = (
    before: ProfileDataSummary | undefined,
    after: ProfileDataSummary,
    change: (items: ProfileDataSummary[]) => ProfileDataSummary[],
  ) => {
    const moves = group && (!before || groupKeyOf(before, group) !== groupKeyOf(after, group));
    if (moves && list.hasMore) list.reload();
    else list.update(change);
  };

  const onRename = async (profile: ProfileDataSummary) => {
    const names = await askNames({
      heading: tr("profiles.renameTitle"),
      confirm: tr("profiles.save"),
      title: profile.title,
      project: profile.project,
      employeeId: profile.employee?.id ?? null,
    });
    if (
      !names ||
      (names.title === profile.title &&
        names.project === profile.project &&
        (names.employeeId ?? null) === (profile.employee?.id ?? null))
    ) {
      return;
    }
    try {
      const updated = await ProfileDataService.profileDataControllerUpdate(profile.id, names);
      const renamed = summaryOf(updated);
      updateList(profile, renamed, (items) =>
        items
          .map((item) =>
            item.id === updated.id
              ? // What the employee proposes stays while the profile is theirs
                {
                  ...renamed,
                  hasRevision: item.hasRevision && item.employee?.id === renamed.employee?.id,
                  isShared: item.isShared,
                }
              : item,
          )
          // Given to another employee, it leaves the list of this one
          .filter(({ employee }) => !shownOf || employee?.id === shownOf),
      );
    } catch {
      fail();
    }
  };

  const onDuplicate = async (profile: ProfileDataSummary) => {
    const names = await askNames({
      heading: tr("profiles.duplicateTitle"),
      confirm: tr("profiles.create"),
      title: freeTitle(profile.title, titlesOf(profile.employee?.id)),
      // A copy is usually made for another vacancy
      project: "",
    });
    if (!names) return;
    try {
      const copy = await ProfileDataService.profileDataControllerDuplicate(profile.id, names);
      const added = summaryOf(copy);
      updateList(undefined, added, (items) => [added, ...items]);
      notifications.show({ color: "green", message: tr("profiles.duplicated", { title: copy.title }) });
    } catch (error) {
      failToAdd(error);
    }
  };

  /** The profile whose sharing with its employee is being chosen. */
  const [sharingOf, setSharingOf] = useState<ProfileDataSummary>();
  const setSharing = async ({ id, employee, updatedAt }: ProfileDataSummary, sharing: Sharing) => {
    if (!employee) return;
    try {
      const updated = await ProfileDataService.profileDataControllerUpdate(id, {
        employeeId: employee.id,
        ...sharing,
        // It may be of somebody else by now, and would go back to this employee
        updatedAt,
      });
      const { visibility, employeeAccess } = updated;
      const shown = { visibility, employeeAccess, updatedAt: updated.updatedAt };
      list.update((items) => items.map((item) => (item.id === id ? { ...item, ...shown } : item)));
      const done = visibility === "INTERNAL" ? "stopped" : employeeAccess === "EDIT" ? "doneProposes" : "done";
      notifications.show({ color: "green", message: tr(`company.sharing.${done}`, { name: employee.fullName }) });
    } catch (error) {
      if (statusOf(error) !== 409) return fail();
      list.reload();
      notifications.show({ color: "yellow", message: tr("company.sharing.changed") });
    }
  };

  /** The profile whose employee is being made of it. */
  const [withoutEmployee, setWithoutEmployee] = useState<ProfileDataSummary>();
  const onAssigned = (profile: ProfileDataSummary, { employee, before, updatedAt }: Assigned) => {
    // Somebody has changed more than what the card shows
    if (before !== profile.updatedAt) return list.reload();
    const after = { ...profile, employee, updatedAt, visibility: "INTERNAL", employeeAccess: "READ" } as const;
    updateList(profile, after, (items) => items.map((item) => (item.id === profile.id ? after : item)));
  };

  const onMain = async (profile: ProfileDataSummary) => {
    const { id, isMain } = profile;
    try {
      await ProfileDataService.profileDataControllerMarkMain(id, { isMain: !isMain });
      const marked = { ...profile, isMain: !isMain };
      updateList(profile, marked, (items) => items.map((item) => (item.id === id ? { ...item, isMain: !isMain } : item)));
    } catch {
      fail();
    }
  };

  /** What a question calls a profile: in a company many have the same title. */
  const nameOf = (profile: ProfileDataSummary) => {
    const { main } = profileHeading(profile, manages ? "COMPANY" : "PERSONAL");
    return main === profile.title ? main : `${main} · ${profile.title}`;
  };

  const onDelete = async (profile: ProfileDataSummary) => {
    const shared = await sharedProfiles([profile.id]);
    if (shared === "signedOut") return;
    modals.openConfirmModal({
      title: tr("profiles.deleteTitle"),
      children: (
        <Stack gap="sm">
          <Text size="sm">{tr("profiles.deleteText", { title: nameOf(profile) })}</Text>
          {shared?.length !== 0 && (
            <Alert color="yellow">{tr(shared ? "share.deleteProfile" : "share.unknown.delete")}</Alert>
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
        } catch {
          fail();
        }
      },
    });
  };

  /** The list has no documents: the whole record is loaded to export it. */
  const onExport = async (profile: ProfileDataSummary) => {
    if (!jsonTools) return;
    try {
      const record = await ProfileDataService.profileDataControllerFindOne(profile.id);
      saveFile(await jsonTools.exportedFile(record.title, record.content as JsonResume));
    } catch {
      fail();
    }
  };

  return {
    onRename,
    onDuplicate,
    onMain,
    onDelete,
    onExport,
    sharingOf,
    setSharingOf,
    setSharing,
    withoutEmployee,
    setWithoutEmployee,
    onAssigned,
  };
}
