import { Alert, Button, Group, NumberInput, Stack, Textarea, TextInput } from "@mantine/core";
import { useMutation } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { OffersService } from "@repo/api-client";
import { useProfileT } from "../../profile-data/i18n";
import { AnonymousFields } from "../anonymous-fields";
import type { Anonymous } from "../use-anonymous-resume";
import type { Offer, OfferPerson } from "./offers";
import type { ChangeOffer } from "./use-offer";

/** Named as the inputs in the page. */
type Fields = {
  "person-role": string;
  "person-summary": string;
  "person-available": string;
  "person-allocation": number | string;
  "person-rate": string;
  anonymous: Anonymous | null;
};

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
  const { register, handleSubmit, control } = useForm<Fields>({
    defaultValues: {
      "person-role": person.role,
      "person-summary": person.summary,
      "person-available": person.availableFrom ?? "",
      "person-allocation": person.allocation ?? "",
      "person-rate": person.rate,
      anonymous: person.anonymous ? { alias: person.alias } : null,
    },
  });

  const { mutate: save, isPending: busy, data: problem } = useMutation({
    mutationFn: ({ "person-allocation": allocation, anonymous, ...fields }: Fields) =>
      change(() =>
        OffersService.offersControllerUpdatePerson(offer.id, person.id, {
          role: fields["person-role"],
          summary: fields["person-summary"],
          availableFrom: fields["person-available"] || null,
          allocation: typeof allocation === "number" ? allocation : null,
          rate: fields["person-rate"],
          anonymous: anonymous !== null,
          ...anonymous,
        }),
      ),
    onSuccess: (refused) => {
      if (!refused) onDone();
    },
  });

  return (
    <form onSubmit={(event) => void handleSubmit((fields) => save(fields))(event)}>
      <Stack gap="sm">
        <TextInput
          data-autofocus
          label={tr("company.offers.person.role")}
          description={tr("company.offers.person.roleHint")}
          autoComplete="off"
          maxLength={200}
          {...register("person-role")}
        />
        <Textarea
          label={tr("company.offers.person.summary")}
          autosize
          minRows={3}
          maxRows={10}
          maxLength={2000}
          {...register("person-summary")}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextInput
            label={tr("company.offers.person.availableFrom")}
            type="date"
            {...register("person-available")}
          />
          <Controller
            control={control}
            name="person-allocation"
            render={({ field: { name, value, onChange } }) => (
              <NumberInput
                label={tr("company.offers.person.allocation")}
                name={name}
                min={1}
                max={100}
                allowDecimal={false}
                allowNegative={false}
                suffix="%"
                value={value}
                onChange={onChange}
              />
            )}
          />
        </div>
        <TextInput
          label={tr("company.offers.person.rate")}
          description={tr(offer.showRates ? "company.offers.person.rateShown" : "company.offers.person.rateHidden")}
          autoComplete="off"
          maxLength={60}
          {...register("person-rate")}
        />
        <Controller
          control={control}
          name="anonymous"
          render={({ field: { value, onChange } }) => (
            // `undefined` is no value of a field in the library
            <AnonymousFields value={value ?? undefined} onChange={(next) => onChange(next ?? null)} />
          )}
        />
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
