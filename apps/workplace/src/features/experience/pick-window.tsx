import { type ReactNode, useState } from "react";
import { Badge, Button, Checkbox, Group, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { ChevronDown, ChevronRight } from "lucide-react";
import { sectionOf } from "../profile-data/components/sections/definitions";
import { useProfileT } from "../profile-data/i18n";
import type { JsonResume } from "../profile-data/model/types";
import { addPicked, newOnly, type Offer, offersOf, type Part, type Picked } from "./model/pick";
import { EXPERIENCE_SECTIONS } from "./model/sections";

type PickEntriesProps = {
  /** Where the entries come from. */
  source: JsonResume;
  /** The document they are added to. */
  into: JsonResume;
  /** Whether what is new is chosen beforehand. */
  startsWithNew?: boolean;
  onAdd: (content: JsonResume) => void;
  onClose: () => void;
};

/** What the source has and the document lacks, to choose from: whole entries, or single points of them. */
export function PickEntries({ source, into, startsWithNew = false, onAdd, onClose }: PickEntriesProps) {
  const { tr } = useProfileT();
  const [offers] = useState(() => offersOf(source, into));
  const [picked, setPicked] = useState<Picked>(() => (startsWithNew ? newOnly(offers) : {}));
  const count = Object.keys(picked).length;

  const pick: OnPick = (key, parts) => setPicked((now) => withPicked(now, key, parts));
  const add = () => {
    const { content, left } = addPicked(into, source, picked);
    onAdd(content);
    if (left > 0) notifications.show({ color: "yellow", message: tr("experience.pick.noRoom", { count: left }) });
    onClose();
  };

  if (offers.length === 0) return <Text size="sm">{tr("experience.pick.nothing")}</Text>;
  return (
    <Stack gap="lg">
      <OfferList offers={offers} picked={picked} onPick={pick} />
      {/* The list may be long: the button stays in sight */}
      <Group justify="flex-end" className="sticky bottom-0 z-10 -mx-4 -mb-4 border-t bg-background px-4 py-3">
        <Button variant="default" onClick={onClose}>
          {tr("experience.cancel")}
        </Button>
        <Button disabled={count === 0} onClick={add}>
          {tr("experience.pick.add", { count })}
        </Button>
      </Group>
    </Stack>
  );
}

export type OnPick = (key: string, parts: readonly string[] | undefined) => void;

/** The choice with these parts of one entry, or without the entry. */
export function withPicked(picked: Picked, key: string, parts: readonly string[] | undefined): Picked {
  const others = Object.entries(picked).filter(([other]) => other !== key);
  return Object.fromEntries(parts ? [...others, [key, parts] as const] : others);
}

type Notes = {
  /** What to say of an entry below its name. */
  noteOf?: (offer: Offer) => ReactNode;
  partNoteOf?: (offer: Offer, part: Part) => ReactNode;
  /** Whether the points of an entry are in sight from the start. */
  startsOpen?: (offer: Offer) => boolean;
};

/** Entries to tick, section by section. */
export function OfferList({ offers, picked, onPick, ...notes }: { offers: readonly Offer[]; picked: Picked; onPick: OnPick } & Notes) {
  const { tr } = useProfileT();
  return EXPERIENCE_SECTIONS.map((section) => {
    const inside = offers.filter((offer) => offer.section === section);
    if (inside.length === 0) return null;
    return (
      <fieldset key={section} className="min-w-0">
        <Text component="legend" fw={600} mb={8}>
          {tr(`profileEditor.sections.${section}.title`)}
        </Text>
        <Stack gap="sm">
          {inside.map((offer) => (
            <OfferRow key={offer.key} offer={offer} chosen={picked[offer.key]} onPick={(parts) => onPick(offer.key, parts)} {...notes} />
          ))}
        </Stack>
      </fieldset>
    );
  });
}

function OfferRow({
  offer,
  chosen,
  onPick,
  noteOf,
  partNoteOf,
  startsOpen,
}: Notes & {
  offer: Offer;
  /** The chosen parts; undefined while nothing of the entry is. */
  chosen: readonly string[] | undefined;
  onPick: (parts: readonly string[] | undefined) => void;
}) {
  const { section, item, held, parts } = offer;
  const { tr } = useProfileT();
  const [opened, setOpened] = useState(() => startsOpen?.(offer) ?? false);
  const note = noteOf?.(offer);
  const heading = sectionOf(section).heading(item, tr("profileEditor.present"));
  const title = heading.title || tr("experience.pick.untitled");
  const isWhole = chosen !== undefined && chosen.length === parts.length;

  /** In the order they have; an entry that is there already needs at least one of them. */
  const toggle = (key: string) => {
    const next = parts
      .filter((part) => (part.key === key) !== (chosen?.includes(part.key) ?? false))
      .map((part) => part.key);
    onPick(held && next.length === 0 ? undefined : next);
  };

  return (
    <div>
      <Checkbox
        checked={isWhole}
        indeterminate={chosen !== undefined && !isWhole}
        onChange={() => onPick(isWhole ? undefined : parts.map(({ key }) => key))}
        label={
          <span className="wrap-anywhere">
            {title}
            {heading.subtitle && <span className="block text-sm text-muted-foreground">{heading.subtitle}</span>}
          </span>
        }
      />
      {note && <div className="pl-7.5">{note}</div>}
      {parts.length > 0 && (
        <div className="pl-7">
          <Group gap="xs">
            <Button
              variant="subtle"
              size="compact-sm"
              px={0}
              className="pointer-coarse:h-10"
              leftSection={opened ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              aria-expanded={opened}
              aria-label={`${tr("experience.pick.points", { chosen: chosen?.length ?? 0, count: parts.length })}: ${title}`}
              onClick={() => setOpened(!opened)}
            >
              {tr("experience.pick.points", { chosen: chosen?.length ?? 0, count: parts.length })}
            </Button>
            {held && (
              <Badge variant="light" color="gray" tt="none">
                {tr("experience.pick.held")}
              </Badge>
            )}
          </Group>
          {opened && (
            <Stack gap={6} mt={4}>
              {parts.map((part) => (
                <Checkbox
                  key={part.key}
                  size="xs"
                  checked={chosen?.includes(part.key) ?? false}
                  onChange={() => toggle(part.key)}
                  label={
                    <>
                      <PartText part={part} />
                      {partNoteOf?.(offer, part)}
                    </>
                  }
                />
              ))}
            </Stack>
          )}
        </div>
      )}
    </div>
  );
}

function PartText({ part }: { part: Part }) {
  const { tr } = useProfileT();
  return (
    <span className="text-sm wrap-anywhere">
      {part.kind === "point" ? part.text : tr("experience.pick.technologies", { names: part.names.join(", ") })}
    </span>
  );
}
