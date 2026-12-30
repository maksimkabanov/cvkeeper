import { lazy, Suspense } from "react";
import { Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { ApiError, ProfileDataService } from "@repo/api-client";
import { ToOffer } from "../../company/people/chosen-people";
import { CopiesForClient } from "../../company/copies-for-client";
import { ShareWithEmployee, type Sharing } from "../../company/share-with-employee";
import { preferenceOf } from "../../preferences/preferences";
import type { LinkOptions, Look } from "../../resume-links/api";
import { sharedProfiles } from "../../resume-links/shared-profiles";
import { useProfileT } from "../i18n";
import type { ChoiceAction } from "../model/choice";
import { keepChoice } from "./use-profile-choice";

const LinkLookDialog = lazy(() =>
  import("../../resume-links/components/link-look-dialog").then((dialog) => ({ default: dialog.LinkLookDialog })),
);

const SideBySide = lazy(() =>
  import("../../resumes/components/side-by-side").then((dialog) => ({ default: dialog.SideBySide })),
);

/** The whole resume, as its owner sees it. */
const WHOLE: LinkOptions = { access: "ANYONE", hidden: [], anonymous: false, alias: "" };

/** Goes on with the chosen profiles over the list, for the actions without a page of their own. */
export function ChoiceWindow({
  action,
  profileIds,
  employeeOf,
  onClose,
  onSend,
}: {
  action: ChoiceAction;
  profileIds: string[];
  /** Whose resume a profile is, as the list shows it. */
  employeeOf: (profileId: string) => string | undefined;
  onClose: () => void;
  /** A change is sent, after the window has closed; what it returns is called with whether it was made. */
  onSend: () => (changed: boolean) => void;
}) {
  const { tr } = useProfileT();

  const change = async (run: () => Promise<{ profiles: number }>, notFound = tr("profiles.errorGeneric")) => {
    const finish = onSend();
    try {
      const { profiles } = await run();
      notifications.show({ color: "green", message: tr("profiles.choice.done", { count: profiles }) });
      finish(true);
    } catch (error) {
      finish(false);
      const gone = error instanceof ApiError && error.status === 404;
      notifications.show({ color: "red", message: gone ? notFound : tr("profiles.errorGeneric") });
    }
  };

  const giveLook = (look: Look) =>
    change(() => ProfileDataService.profileDataControllerChangeLooks({ profileIds, look }));

  const share = (sharing: Sharing) => {
    const profiles = profileIds.flatMap((id) => {
      const employeeId = employeeOf(id);
      return employeeId ? [{ id, employeeId }] : [];
    });
    const nobody = tr("company.sharing.manyNone");
    if (profiles.length === 0) return void notifications.show({ color: "red", message: nobody });
    void change(() => ProfileDataService.profileDataControllerShare({ profiles, ...sharing }), nobody);
  };

  /** Asks first when readers of links that follow the profiles would see the change at once. */
  const onLook = async (look: Look) => {
    if (!preferenceOf("warnAboutReaders")) return giveLook(look);
    const shared = await sharedProfiles(profileIds);
    if (shared === "signedOut") return;
    if (shared && !shared.some(({ showsLook }) => showsLook)) return giveLook(look);
    modals.openConfirmModal({
      title: tr(shared ? "share.replace.title" : "share.unknown.title"),
      children: <Text size="sm">{tr(shared ? "profiles.choice.lookReaders" : "share.unknown.text")}</Text>,
      labels: { confirm: tr("share.useLook"), cancel: tr("profiles.cancel") },
      onConfirm: () => void giveLook(look),
    });
  };

  if (action === "offer") return <ToOffer opened onClose={onClose} profileDataIds={profileIds} />;
  if (action === "copies") {
    return <CopiesForClient profileIds={profileIds} onClose={onClose} onSend={onSend} />;
  }
  if (action === "sideBySide") {
    return (
      <Suspense>
        {/* Whoever comes back from the editor finds them still chosen */}
        <SideBySide profileIds={profileIds} onOpen={() => keepChoice(action, profileIds)} onClose={onClose} />
      </Suspense>
    );
  }
  if (action === "sharing") {
    return (
      <ShareWithEmployee
        title={tr("company.sharing.manyTitle")}
        note={tr("company.sharing.manyNote")}
        onSave={share}
        onClose={onClose}
      />
    );
  }
  if (action === "look") {
    const { templateId = "", settings } = preferenceOf("print");
    return (
      <Suspense>
        <LinkLookDialog
          opened
          profileId={profileIds[0] ?? ""}
          options={WHOLE}
          look={{ templateId, settings }}
          follows
          title={tr("profiles.choice.look")}
          note={tr("profiles.choice.lookNote", { count: profileIds.length })}
          onApply={(look) => void onLook(look)}
          onClose={onClose}
        />
      </Suspense>
    );
  }
  return null;
}
