import { useState } from "react";
import { ActionIcon, Alert, Badge, Button, Group, Menu, Paper, Stack, Text, Title } from "@mantine/core";
import { ArrowDown, ArrowUp, MoreHorizontal, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { OffersService } from "@repo/api-client";
import { useProfileT } from "../../profile-data/i18n";
import { Modal } from "../../windows/windows";
import { CheckNames } from "../client-names";
import { AddPeople } from "./add-people";
import { moved, PEOPLE_MAX, type Offer, type OfferPerson } from "./offers";
import { PersonForm } from "./person-form";
import type { ChangeOffer } from "./use-offer";

/** The people of an offer in the order the client sees them. */
export function OfferPeople({
  offer,
  busy,
  change,
}: {
  offer: Offer;
  busy: boolean;
  change: ChangeOffer;
}) {
  const { tr } = useProfileT();
  const [adding, setAdding] = useState(false);
  /** Stays while the window closes. */
  const [edited, setEdited] = useState<OfferPerson>();
  const [editing, setEditing] = useState(false);
  const [problem, setProblem] = useState<string>();
  const { id, people } = offer;
  const ids = people.map((person) => person.id);
  const run = async (request: () => Promise<Offer>) => setProblem(await change(request));
  const move = (personId: string, by: -1 | 1) =>
    void run(() => OffersService.offersControllerUpdate(id, { order: moved(ids, personId, by) }));

  return (
    <Paper withBorder radius="lg" p="md" component="section" aria-labelledby="offer-people">
      <Modal opened={adding} onClose={() => setAdding(false)} title={tr("company.offers.addPeople")}>
        <AddPeople offer={offer} onDone={() => setAdding(false)} change={change} />
      </Modal>
      <Modal opened={editing} onClose={() => setEditing(false)} title={edited ? titleOf(edited) : ""}>
        {edited && <PersonForm key={edited.id} offer={offer} person={edited} onDone={() => setEditing(false)} change={change} />}
      </Modal>
      <Stack gap="md">
        <Group justify="space-between" gap="sm">
          <Title order={2} size="h4" id="offer-people">
            {tr("company.offers.people")}
          </Title>
          {people.length < PEOPLE_MAX && (
            <Button variant="light" leftSection={<Plus size={16} />} onClick={() => setAdding(true)}>
              {tr("company.offers.addPeople")}
            </Button>
          )}
        </Group>
        <Text size="sm" c="dimmed">
          {tr(people.length === 0 ? "company.offers.noPeople" : "company.offers.copies")}
        </Text>
        {problem && <Alert color="yellow" role="alert">{problem}</Alert>}
        {people.length > 0 && (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {people.map((person, index) => (
              <PersonRow
                key={person.id}
                person={person}
                showRates={offer.showRates}
                busy={busy}
                onEdit={() => {
                  setEdited(person);
                  setEditing(true);
                }}
                onUp={index > 0 ? () => move(person.id, -1) : undefined}
                onDown={index < people.length - 1 ? () => move(person.id, 1) : undefined}
                onRenew={() =>
                  void run(() =>
                    OffersService.offersControllerUpdatePerson(id, person.id, { renewResume: true }),
                  )
                }
                onRemove={() => void run(() => OffersService.offersControllerRemovePerson(id, person.id))}
              />
            ))}
          </ul>
        )}
        {people.some(({ anonymous }) => anonymous) && <CheckNames />}
      </Stack>
    </Paper>
  );
}

/** For the managers, who have to know whom they offer: the name also of an anonymous person. */
const titleOf = ({ name, profileDataTitle }: OfferPerson) => name || profileDataTitle;

function PersonRow({
  person,
  showRates,
  busy,
  onEdit,
  onUp,
  onDown,
  onRenew,
  onRemove,
}: {
  person: OfferPerson;
  showRates: boolean;
  busy: boolean;
  onEdit: () => void;
  onUp: (() => void) | undefined;
  onDown: (() => void) | undefined;
  onRenew: () => void;
  onRemove: () => void;
}) {
  const { tr, locale } = useProfileT();
  const { role, availableFrom, allocation, rate, anonymous, alias, profileChanged } = person;
  const title = titleOf(person);
  const from =
    availableFrom &&
    new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(availableFrom));
  const facts = [
    role,
    from && tr("company.offers.from", { date: from }),
    allocation && `${allocation}%`,
    showRates && rate,
  ].filter(Boolean);

  return (
    <li className="flex items-start gap-3 p-3">
      <div className="min-w-0 flex-1">
        <Text fw={600} className="wrap-anywhere">
          {title}
        </Text>
        {facts.length > 0 && (
          <Text size="sm" c="dimmed" className="wrap-anywhere">
            {facts.join(" · ")}
          </Text>
        )}
        <Group gap={6} mt={6}>
          <Badge variant={anonymous ? "outline" : "light"} color={anonymous ? "dark" : "yellow"} tt="none">
            {anonymous
              ? alias
                ? tr("company.offers.shownAs", { alias })
                : tr("company.offers.initials")
              : tr("company.offers.named")}
          </Badge>
        </Group>
        {profileChanged && (
          <Group gap="xs" mt="xs">
            <Text size="sm">{tr("company.offers.changed")}</Text>
            <Button size="xs" variant="light" leftSection={<RefreshCw size={14} />} disabled={busy} onClick={onRenew}>
              {tr("company.offers.renew")}
            </Button>
          </Group>
        )}
      </div>
      <ActionIcon
        variant="subtle"
        color="gray"
        aria-label={tr("company.offers.edit", { name: title })}
        className="shrink-0 pointer-coarse:size-10"
        onClick={onEdit}
      >
        <Pencil size={16} />
      </ActionIcon>
      <Menu position="bottom-end" withinPortal shadow="md">
        <Menu.Target>
          <ActionIcon
            variant="subtle"
            color="gray"
            aria-label={tr("company.employees.actions", { name: title })}
            className="shrink-0 pointer-coarse:size-10"
          >
            <MoreHorizontal size={18} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item leftSection={<ArrowUp size={14} />} disabled={busy || !onUp} onClick={onUp}>
            {tr("company.offers.up")}
          </Menu.Item>
          <Menu.Item leftSection={<ArrowDown size={14} />} disabled={busy || !onDown} onClick={onDown}>
            {tr("company.offers.down")}
          </Menu.Item>
          <Menu.Divider />
          <Menu.Item color="red" leftSection={<Trash2 size={14} />} disabled={busy} onClick={onRemove}>
            {tr("company.offers.removePerson")}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </li>
  );
}
