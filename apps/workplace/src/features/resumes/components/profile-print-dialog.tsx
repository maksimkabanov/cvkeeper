import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Alert, Button, Paper, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { skipToken, useQuery } from "@tanstack/react-query";
import { ProfileDataService } from "@repo/api-client";
import { useCompany } from "../../company/use-company";
import type { NamedProfile } from "../../profile-data/components/profile-heading";
import { useProfileT } from "../../profile-data/i18n";
import { summaryOf } from "../../profile-data/model/summary";
import { useResumeLinks } from "../../resume-links/links-context";
import { preferenceOf } from "../../preferences/preferences";
import type { PrintChoice } from "../model/print-choice";
import { lookOfProfile } from "../model/profile-look";
import { PrintDialog } from "./print-dialog";
import { ProfilePicker } from "./profile-picker";
import { useLook } from "./use-template-choice";

/**
 * Printing of saved profiles over any page: the print dialog with a list to
 * pick the profile from. The profile is in the address (`?print=<id>`), so
 * "back" closes the dialog and a reload keeps it; `?print` without an id
 * stands for the first profile of the list.
 */
export function useProfilePrint() {
  const { tr } = useProfileT();
  const { share } = useResumeLinks();
  const { employees, mayEdit } = useCompany();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const id = searchParams.get("print");
  /** Names the profile in the picker while its document loads. */
  const [picked, setPicked] = useState<NamedProfile>();
  /** The lists have no documents: the profile to print is loaded whole. */
  const { data: loaded, isError: profileFailed } = useQuery({
    queryKey: ["profiles", "print", id],
    queryFn: id
      ? async () => {
          const record = await ProfileDataService.profileDataControllerFindOne(id);
          return { record, source: { title: record.title, content: record.content } };
        }
      : skipToken,
    // As it is saved now, and the same while the dialog is open: it is what gets printed
    gcTime: 0,
    refetchOnReconnect: false,
  });
  /** What was chosen here for the open profile; nothing is saved. */
  const [chosenLook, setChosenLook] = useState<PrintChoice>();
  const look = useLook(
    chosenLook ?? (loaded && lookOfProfile(loaded.record)) ?? preferenceOf("print"),
    setChosenLook,
  );
  const { data: first, isError: listFailed } = useQuery({
    queryKey: ["profiles", "print-first"],
    queryFn: async () => (await ProfileDataService.profileDataControllerFindPage(1)).items[0]?.id ?? null,
    enabled: id === "",
    gcTime: 0,
  });
  const empty = first === null;
  const failed = id === "" ? listFailed : profileFailed;

  const show = useCallback(
    (profileId: string, replace: boolean) =>
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.set("print", profileId);
          return next;
        },
        { replace },
      ),
    [setSearchParams],
  );
  const close = useCallback(
    () =>
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.delete("print");
          return next;
        },
        { replace: true },
      ),
    [setSearchParams],
  );

  useEffect(() => {
    if (id === "" && first) show(first, true);
  }, [id, first, show]);

  useEffect(() => setChosenLook(undefined), [id]);

  useEffect(() => {
    if (!failed) return;
    notifications.show({ color: "red", message: tr("resumeEditor.profileFailed") });
    close();
  }, [failed, tr, close]);

  // Of the record once it is there; its employee is known by name when the employees are
  const named = useMemo(
    () => (loaded?.record.id === id ? loaded && summaryOf(loaded.record, employees?.items) : undefined),
    [loaded, id, employees],
  );

  const dialog = (
    <PrintDialog
      opened={id !== null}
      source={id && loaded?.record.id === id ? loaded.source : undefined}
      onClose={close}
      look={look}
      onShare={id && mayEdit ? (anonymous) => share({ profileId: id, anonymous }) : undefined}
      picker={
        <Paper withBorder radius="lg" p="md">
          <ProfilePicker
            value={named ?? (picked?.id === id ? picked : undefined)}
            onChange={(profile) => {
              setPicked(profile);
              show(profile.id, true);
            }}
          />
        </Paper>
      }
      nothingToPrint={
        id === "" && empty ? (
          <Alert color="yellow" title={tr("resumeEditor.noProfiles")} maw={600}>
            <Text size="sm">{tr(mayEdit ? "resumeEditor.noProfilesText" : "company.reader.empty")}</Text>
            <Button
              size="xs"
              variant="light"
              mt="sm"
              onClick={() => navigate("/profiles", { replace: true })}
            >
              {tr("resumeEditor.toProfiles")}
            </Button>
          </Alert>
        ) : undefined
      }
    />
  );

  return {
    /** Opens the dialog for a profile, without one for the first of the list. */
    open: (profileId = "") => show(profileId, false),
    dialog,
  };
}
