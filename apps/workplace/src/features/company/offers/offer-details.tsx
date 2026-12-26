import { useState, type FormEvent } from "react";
import { Alert, Button, Group, Paper, Radio, Stack, Switch, Text, Textarea, TextInput, Title } from "@mantine/core";
import { OffersService } from "@repo/api-client";
import { useProfileT } from "../../profile-data/i18n";
import { ChangeLookButton } from "../../resume-links/components/change-look-button";
import { useUnsavedChanges } from "../../unsaved/use-unsaved-changes";
import { DAYS_MAX, dayOf, endOf, type Offer } from "./offers";
import type { ChangeOffer } from "./use-offer";

const ACCESS = ["ANYONE", "SIGNED_IN"] as const satisfies Offer["access"][];
const DAY_MS = 24 * 60 * 60 * 1000;

const valuesOf = ({ title, clientName, intro, contactName, contactEmail, showRates, access, expiresAt }: Offer) => ({
  title,
  clientName,
  intro,
  contactName,
  contactEmail,
  showRates,
  access,
  until: dayOf(expiresAt),
});
type Values = ReturnType<typeof valuesOf>;

/** The text of the offer, whom it is for and how long it is valid. */
export function OfferDetails({
  offer,
  busy,
  change,
}: {
  offer: Offer;
  busy: boolean;
  change: ChangeOffer;
}) {
  const { tr } = useProfileT();
  const saved = valuesOf(offer);
  const [problem, setProblem] = useState<string>();
  /** Only what was typed: the rest follows the offer. */
  const [typed, setTyped] = useState<Partial<Values>>({});
  const values = { ...saved, ...typed };
  const dirty = (Object.keys(saved) as (keyof Values)[]).some((key) => values[key] !== saved[key]);
  useUnsavedChanges(dirty);
  const set = (next: Partial<Values>) => setTyped((current) => ({ ...current, ...next }));
  const field = (name: "title" | "clientName" | "intro" | "contactName" | "contactEmail" | "until") => ({
    name: `offer-${name}`,
    autoComplete: "off",
    value: values[name],
    onChange: (event: { currentTarget: { value: string } }) => set({ [name]: event.currentTarget.value }),
  });

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const { until, ...texts } = values;
    // The same day keeps its hour
    const sent = { ...texts, ...(until !== saved.until && { expiresAt: endOf(until) }) };
    const refused = await change(() => OffersService.offersControllerUpdate(offer.id, sent));
    setProblem(refused);
    if (refused) return;
    // What was typed meanwhile stays
    setTyped((current) =>
      Object.fromEntries(Object.entries(current).filter(([key, value]) => value !== typed[key as keyof Values])),
    );
  };
  const [first] = offer.people;

  return (
    <Paper withBorder radius="lg" p="md" component="section" aria-labelledby="offer-details">
      <form onSubmit={(event) => void save(event)}>
        <Stack gap="md">
          <Title order={2} size="h4" id="offer-details">
            {tr("company.offers.details")}
          </Title>
          <TextInput label={tr("company.offers.fields.title")} maxLength={200} {...field("title")} />
          <Textarea
            label={tr("company.offers.fields.intro")}
            description={tr("company.offers.fields.introHint")}
            autosize
            minRows={3}
            maxRows={12}
            maxLength={5000}
            {...field("intro")}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label={tr("company.offers.fields.contactName")} maxLength={200} {...field("contactName")} />
            <TextInput
              label={tr("company.offers.fields.contactEmail")}
              type="email"
              maxLength={254}
              {...field("contactEmail")}
            />
            <TextInput
              label={tr("company.offers.fields.until")}
              type="date"
              required
              withAsterisk={false}
              // The day of an offer that is over may stay while its texts are changed
              min={values.until === saved.until ? undefined : dayOf(new Date())}
              max={dayOf(new Date(Date.now() + (DAYS_MAX - 1) * DAY_MS))}
              {...field("until")}
            />
            <TextInput
              label={tr("company.offers.fields.client")}
              description={tr("company.offers.fields.clientHint")}
              inputWrapperOrder={["label", "input", "description"]}
              maxLength={200}
              {...field("clientName")}
            />
          </div>
          <Radio.Group
            label={tr("share.access.label")}
            value={values.access}
            onChange={(access) => set({ access: access as Offer["access"] })}
          >
            <Stack gap="xs" mt="xs">
              {ACCESS.map((access) => (
                <Radio key={access} value={access} label={tr(`share.access.${access}.label`)} />
              ))}
            </Stack>
          </Radio.Group>
          <Switch
            label={tr("company.offers.fields.showRates")}
            checked={values.showRates}
            onChange={({ currentTarget: { checked } }) => set({ showRates: checked })}
          />
          {problem && <Alert color="yellow" role="alert">{problem}</Alert>}
          <Group justify="space-between" gap="sm">
            {first ? (
              <Group gap="xs">
                <Text size="sm" c="dimmed">
                  {tr("company.offers.look")}
                </Text>
                <ChangeLookButton
                  profileId={first.profileDataId}
                  options={{ access: offer.access, hidden: [], anonymous: first.anonymous, alias: first.alias }}
                  follows={false}
                  look={offer}
                  disabled={busy}
                  onApply={(look) =>
                    void change(() => OffersService.offersControllerUpdate(offer.id, look)).then(setProblem)
                  }
                />
              </Group>
            ) : (
              <span />
            )}
            <Button type="submit" loading={busy} disabled={!dirty || !values.title.trim()}>
              {tr("profiles.save")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Paper>
  );
}
