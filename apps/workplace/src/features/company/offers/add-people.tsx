import { useState } from "react";
import { Alert, Button, Group, Stack } from "@mantine/core";
import { OffersService } from "@repo/api-client";
import { useProfileT } from "../../profile-data/i18n";
import { ProfileChooser } from "../profile-chooser";
import { PEOPLE_MAX, type Offer } from "./offers";
import type { ChangeOffer } from "./use-offer";

/** Chooses profiles of the company for an offer, several at once. */
export function AddPeople({
  offer,
  onDone,
  change,
}: {
  offer: Offer;
  onDone: () => void;
  change: ChangeOffer;
}) {
  const { tr } = useProfileT();
  const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const added = new Set(offer.people.map(({ profileDataId }) => profileDataId));

  const add = async () => {
    setBusy(true);
    setProblem(undefined);
    const refused = await change(() =>
      OffersService.offersControllerAddPeople(offer.id, { profileDataIds: chosen }),
    );
    setBusy(false);
    if (refused) setProblem(refused);
    else onDone();
  };

  return (
    <Stack gap="md">
      <ProfileChooser autoFocus chosen={chosen} onChange={setChosen} max={PEOPLE_MAX - added.size} added={added} />
      {problem && <Alert color="yellow" role="alert">{problem}</Alert>}
      <Group justify="flex-end" gap="xs">
        <Button variant="default" onClick={onDone} disabled={busy}>
          {tr("company.cancel")}
        </Button>
        <Button loading={busy} disabled={chosen.length === 0} onClick={() => void add()}>
          {tr("company.offers.addChosen", { count: chosen.length })}
        </Button>
      </Group>
    </Stack>
  );
}
