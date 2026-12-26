import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Button, Paper, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { ProfileDataService } from "@repo/api-client";
import { useCompany } from "../../company/use-company";
import type { NamedProfile } from "../../profile-data/components/profile-heading";
import { useProfileT } from "../../profile-data/i18n";
import { summaryOf } from "../../profile-data/model/summary";
import type { ProfileData } from "../../profile-data/model/types";
import { useResumeLinks } from "../../resume-links/links-context";
import { preferenceOf } from "../../preferences/preferences";
import type { PrintChoice } from "../model/print-choice";
import { lookOfProfile } from "../model/profile-look";
import { PrintDialog, type PrintSource } from "./print-dialog";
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
  const [loaded, setLoaded] = useState<{ record: ProfileData; source: PrintSource }>();
  /** What was chosen here for the open profile; nothing is saved. */
  const [chosenLook, setChosenLook] = useState<PrintChoice>();
  const look = useLook(
    chosenLook ?? (loaded && lookOfProfile(loaded.record)) ?? preferenceOf("print"),
    setChosenLook,
  );
  const [empty, setEmpty] = useState(false);
  const [failed, setFailed] = useState(false);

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
    if (id !== "") return;
    let current = true;
    setEmpty(false);
    ProfileDataService.profileDataControllerFindPage(1).then(
      ({ items: [first] }) => {
        if (!current) return;
        if (first) show(first.id, true);
        else setEmpty(true);
      },
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [id, show]);

  useEffect(() => {
    if (!id) return;
    let current = true;
    setLoaded(undefined);
    setChosenLook(undefined);
    ProfileDataService.profileDataControllerFindOne(id).then(
      (record) => {
        if (!current) return;
        setLoaded({ record, source: { title: record.title, content: record.content } });
      },
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [id]);

  useEffect(() => {
    if (!failed) return;
    setFailed(false);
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
