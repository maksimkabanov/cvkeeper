import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Select, Stack, Text } from "@mantine/core";
import { LoadFailed } from "../../components/load-failed";
import { PageLoader } from "../../components/page-loader";
import { useProfileT } from "../profile-data/i18n";
import type { JsonResume } from "../profile-data/model/types";
import { Modal } from "../windows/windows";
import { mergeExperience, offersOf } from "./model/pick";
import { loadOwnProfiles, type OwnProfile } from "./own-profiles";
import { PickEntries } from "./pick-window";

type Props = {
  opened: boolean;
  /** The history as it is on the screen. */
  into: JsonResume;
  /** Nobody asked for it: with nothing to add it closes by itself. */
  skipsEmpty: boolean;
  onAdd: (content: JsonResume) => void;
  onClose: () => void;
};

/** Fills the gaps of the history from the profiles, all at once or one of them. */
export function AddFromProfiles({ opened, ...props }: Props) {
  const { tr } = useProfileT();
  return (
    <Modal
      opened={opened}
      onClose={props.onClose}
      size="lg"
      title={tr("experience.fromProfiles")}
      closeButtonProps={{ "aria-label": tr("experience.close") }}
    >
      <FromProfiles {...props} />
    </Modal>
  );
}

const ALL = "all";

function FromProfiles({ into, skipsEmpty, onAdd, onClose }: Omit<Props, "opened">) {
  const { tr } = useProfileT();
  const [profiles, setProfiles] = useState<OwnProfile[]>();
  const [failed, setFailed] = useState(false);
  const [from, setFrom] = useState(ALL);

  const load = useCallback(() => {
    let isCurrent = true;
    setFailed(false);
    loadOwnProfiles().then(
      (loaded) => isCurrent && setProfiles(loaded),
      () => isCurrent && setFailed(true),
    );
    return () => {
      isCurrent = false;
    };
  }, []);
  useEffect(() => load(), [load]);

  const isEmpty = useMemo(
    () => skipsEmpty && profiles && offersOf(mergeExperience(profiles.map(({ content }) => content)), into).length === 0,
    [skipsEmpty, profiles, into],
  );
  const latestClose = useRef(onClose);
  useEffect(() => {
    latestClose.current = onClose;
  });
  useEffect(() => {
    if (isEmpty) latestClose.current();
  }, [isEmpty]);

  const source = useMemo(
    () => mergeExperience((profiles ?? []).filter(({ id }) => from === ALL || id === from).map(({ content }) => content)),
    [profiles, from],
  );

  if (failed) return <LoadFailed title={tr("experience.profilesFailed")} onRetry={load} />;
  if (!profiles || isEmpty) return <PageLoader />;
  return (
    <Stack gap="md">
      <Text size="sm" c="dimmed">
        {tr("experience.fromProfilesHint")}
      </Text>
      {profiles.length > 1 && (
        <Select
          label={tr("experience.from")}
          data={[{ value: ALL, label: tr("experience.allProfiles") }, ...profiles.map(({ id, title }) => ({ value: id, label: title }))]}
          value={from}
          allowDeselect={false}
          onChange={(value) => setFrom(value ?? ALL)}
        />
      )}
      <PickEntries key={from} source={source} into={into} startsWithNew onAdd={onAdd} onClose={onClose} />
    </Stack>
  );
}
