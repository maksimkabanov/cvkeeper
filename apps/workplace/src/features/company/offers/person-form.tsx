import { useState, type FormEvent } from "react";
import { Alert, Button, Group, NumberInput, Stack, Textarea, TextInput } from "@mantine/core";
import { OffersService } from "@repo/api-client";
import { useProfileT } from "../../profile-data/i18n";
import { AnonymousFields } from "../anonymous-fields";
import type { Anonymous } from "../use-anonymous-resume";
import type { Offer, OfferPerson } from "./offers";
import type { ChangeOffer } from "./use-offer";

/** What the offer says of a person beside the resume. */
export function PersonForm({
  offer,
  person,
  onDone,
  change,
}: {
  offer: Offer;
  person: OfferPerson;
  onDone: () => void;
  change: ChangeOffer;
}) {
  const { tr } = useProfileT();
  const [role, setRole] = useState(person.role);
  const [summary, setSummary] = useState(person.summary);
  const [availableFrom, setAvailableFrom] = useState(person.availableFrom ?? "");
  const [allocation, setAllocation] = useState<number | string>(person.allocation ?? "");
  const [rate, setRate] = useState(person.rate);
  const [anonymous, setAnonymous] = useState<Anonymous | undefined>(
    person.anonymous ? { alias: person.alias } : undefined,
  );
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setProblem(undefined);
    const refused = await change(() =>
      OffersService.offersControllerUpdatePerson(offer.id, person.id, {
        role,
        summary,
        availableFrom: availableFrom || null,
        allocation: typeof allocation === "number" ? allocation : null,
        rate,
        anonymous: anonymous !== undefined,
        ...anonymous,
      }),
    );
    setBusy(false);
    if (refused) setProblem(refused);
    else onDone();
  };

  return (
    <form onSubmit={(event) => void save(event)}>
      <Stack gap="sm">
        <TextInput
          data-autofocus
          label={tr("company.offers.person.role")}
          description={tr("company.offers.person.roleHint")}
          name="person-role"
          autoComplete="off"
          maxLength={200}
          value={role}
          onChange={(event) => setRole(event.currentTarget.value)}
        />
        <Textarea
          label={tr("company.offers.person.summary")}
          name="person-summary"
          autosize
          minRows={3}
          maxRows={10}
          maxLength={2000}
          value={summary}
          onChange={(event) => setSummary(event.currentTarget.value)}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextInput
            label={tr("company.offers.person.availableFrom")}
            type="date"
            name="person-available"
            value={availableFrom}
            onChange={(event) => setAvailableFrom(event.currentTarget.value)}
          />
          <NumberInput
            label={tr("company.offers.person.allocation")}
            name="person-allocation"
            min={1}
            max={100}
            allowDecimal={false}
            allowNegative={false}
            suffix="%"
            value={allocation}
            onChange={setAllocation}
          />
        </div>
        <TextInput
          label={tr("company.offers.person.rate")}
          description={tr(offer.showRates ? "company.offers.person.rateShown" : "company.offers.person.rateHidden")}
          name="person-rate"
          autoComplete="off"
          maxLength={60}
          value={rate}
          onChange={(event) => setRate(event.currentTarget.value)}
        />
        <AnonymousFields value={anonymous} onChange={setAnonymous} />
        {problem && <Alert color="yellow" role="alert">{problem}</Alert>}
      </Stack>
      <Group justify="flex-end" mt="md" gap="xs">
        <Button variant="default" onClick={onDone} disabled={busy}>
          {tr("company.cancel")}
        </Button>
        <Button type="submit" loading={busy}>
          {tr("profiles.save")}
        </Button>
      </Group>
    </form>
  );
}
