import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { Button, Group, ModalCloseButton, ModalContent, ModalHeader, ModalTitle } from "@mantine/core";
import { FileDown, Pencil } from "lucide-react";
import { ApiError, ProfileDataService } from "@repo/api-client";
import { LoadFailed } from "../../../components/load-failed";
import { PageLoader } from "../../../components/page-loader";
import { useCompany } from "../../company/use-company";
import { ProfileHeading } from "../../profile-data/components/profile-heading";
import { useProfileT } from "../../profile-data/i18n";
import { profileHeading } from "../../profile-data/model/names";
import { summaryOf } from "../../profile-data/model/summary";
import type { ProfileData } from "../../profile-data/model/types";
import { preferenceOf } from "../../preferences/preferences";
import { ModalRoot } from "../../windows/windows";
import { lookOfProfile } from "../model/profile-look";
import { ResumePreview } from "./resume-preview";
import { ResumeStrip } from "./resume-strip";
import { useSavedPdf } from "./use-saved-pdf";
import { useLook } from "./use-template-choice";

/** Saved profiles beside each other over the whole screen, each as the resume it prints to. */
export function SideBySide({
  profileIds,
  onOpen,
  onClose,
}: {
  profileIds: string[];
  /** Called before the editor of one of them opens. */
  onOpen: () => void;
  onClose: () => void;
}) {
  const { tr } = useProfileT();
  return (
    <ModalRoot opened onClose={onClose} fullScreen>
      <ModalContent>
        <div className="flex h-dvh flex-col">
          <ModalHeader className="shrink-0 border-b border-border/60">
            <ModalTitle className="min-w-0 flex-1 truncate" fw={600}>
              {tr("profiles.sideBySide.title")}
            </ModalTitle>
            <ModalCloseButton aria-label={tr("print.close")} />
          </ModalHeader>
          <Resumes profileIds={profileIds} onOpen={onOpen} />
        </div>
      </ModalContent>
    </ModalRoot>
  );
}

function Resumes({ profileIds, onOpen }: { profileIds: string[]; onOpen: () => void }) {
  const { tr } = useProfileT();
  const { mayEdit, manages, employees } = useCompany();
  const savedPdf = useSavedPdf();
  const [records, setRecords] = useState<ProfileData[]>();
  const [failed, setFailed] = useState(false);
  const ids = JSON.stringify(profileIds);

  const load = useCallback(() => {
    let current = true;
    setFailed(false);
    Promise.all((JSON.parse(ids) as string[]).map(recordOf)).then(
      (loaded) => current && setRecords(loaded.filter((record) => record !== undefined)),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [ids]);
  useEffect(load, [load]);

  if (failed) {
    return (
      <div className="p-4">
        <LoadFailed title={tr("profiles.loadFailed")} onRetry={() => void load()} />
      </div>
    );
  }
  if (!records) return <PageLoader />;

  return (
    <ResumeStrip
      label={tr("profiles.sideBySide.names")}
      items={records.map((record) => {
        const profile = summaryOf(record, employees?.items);
        return {
          id: record.id,
          name: profileHeading(profile, manages ? "COMPANY" : "PERSONAL").main,
          heading: (
            <Group justify="space-between" wrap="nowrap" gap="sm">
              <ProfileHeading profile={profile} size="sm" />
              <Group gap="xs" wrap="nowrap" className="shrink-0">
                {(mayEdit || record.employeeAccess === "EDIT") && (
                  <Button
                    component={Link}
                    to={`/profiles/${record.id}`}
                    onClick={onOpen}
                    size="xs"
                    variant="default"
                    leftSection={<Pencil size={14} />}
                    className="pointer-coarse:h-10"
                  >
                    {tr("profiles.sideBySide.open")}
                  </Button>
                )}
                <Button
                  size="xs"
                  variant="default"
                  leftSection={<FileDown size={14} />}
                  onClick={() => void savedPdf.download(record.id)}
                  loading={savedPdf.current === record.id}
                  disabled={savedPdf.busy}
                  aria-label={tr("resumeEditor.downloadPdf")}
                  className="pointer-coarse:h-10"
                >
                  PDF
                </Button>
              </Group>
            </Group>
          ),
          pages: <SavedPages record={record} />,
        };
      })}
    />
  );
}

/** Undefined for a profile that was deleted since the list was loaded: the others are still shown. */
const recordOf = (id: string): Promise<ProfileData | undefined> =>
  ProfileDataService.profileDataControllerFindOne(id).catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  });

/** A profile in the look saved with it, as its PDF has it. */
function SavedPages({ record }: { record: ProfileData }) {
  const { tr } = useProfileT();
  const { chosen, failed, retry } = useLook(lookOfProfile(record) ?? preferenceOf("print"), () => undefined);
  if (failed) return <LoadFailed title={tr("templates.loadFailed")} onRetry={retry} />;
  if (!chosen) return <PageLoader />;
  return (
    <ResumePreview
      {...chosen.request}
      data={record.content}
      title={`${tr("resumeEditor.previewTitle")}: ${record.title}`}
      failedText={tr("resumeEditor.previewFailed")}
    />
  );
}
