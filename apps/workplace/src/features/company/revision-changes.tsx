import { Badge, Card, Group, Stack, Text, Title } from "@mantine/core";
import { sectionOf } from "../profile-data/components/sections/definitions";
import { useProfileT } from "../profile-data/i18n";
import { placeKeys } from "../profile-data/model/replace";
import { diffWords, type DiffPart } from "../tailoring/model/word-diff";
import type { EntryDiff, FieldDiff, SectionDiff } from "./revision-diff";

const LOOK = {
  del: "rounded-sm bg-red-100 text-red-800",
  ins: "rounded-sm bg-green-100 text-green-800 no-underline",
};

function Parts({ parts, tag: Tag }: { parts: DiffPart[]; tag: "del" | "ins" }) {
  return (
    <Text size="sm" className="whitespace-pre-line wrap-anywhere">
      {parts.map(({ text, changed }, index) =>
        changed ? (
          <Tag key={index} className={LOOK[Tag]}>
            {text}
          </Tag>
        ) : (
          <span key={index}>{text}</span>
        ),
      )}
    </Text>
  );
}

function Photo({ src }: { src: string }) {
  const { tr } = useProfileT();
  return <img src={src} alt={tr("profileEditor.fields.image")} className="size-16 rounded-md object-cover" />;
}

function Field({ field, whole }: { field: FieldDiff; whole: boolean }) {
  const { tr } = useProfileT();
  const { path, before, after, base } = field;
  const photo = path === "basics.image";
  const words = diffWords(photo ? "" : before, photo ? "" : after);
  /** All of an added or removed entry is new or gone: marking every word of it would only make it hard to read. */
  const show = (text: string, parts: DiffPart[], tag: "del" | "ins") =>
    photo ? (
      <Photo src={text} />
    ) : (
      <Parts parts={whole ? [{ text, changed: false }] : parts} tag={tag} />
    );
  const labelled = !whole && base !== undefined;
  const version = (name: "base" | "company" | "employee") =>
    labelled && (
      <Text size="xs" fw={600}>
        {tr(`company.revision.versions.${name}`)}
      </Text>
    );
  return (
    <div>
      <Text size="xs" c="dimmed">
        {tr(placeKeys(path).field)}
      </Text>
      <Stack gap={labelled ? 6 : 2}>
        {labelled && (
          <div>
            {version("base")}
            {base && photo ? <Photo src={base} /> : <Parts parts={[{ text: base || "—", changed: false }]} tag="del" />}
          </div>
        )}
        {(before || labelled) && (
          <div>
            {version("company")}
            {before ? show(before, words.before, "del") : "—"}
          </div>
        )}
        {(after || labelled) && (
          <div>
            {version("employee")}
            {after ? show(after, words.after, "ins") : "—"}
          </div>
        )}
      </Stack>
    </div>
  );
}

const COLORS = { added: "green", removed: "red", changed: "blue" } as const;

function Entry({ section, diff }: { section: SectionDiff["id"]; diff: EntryDiff }) {
  const { tr } = useProfileT();
  const { kind, entry, fields, undoes } = diff;
  const inBasics = section === "basics";
  const { title, subtitle } =
    inBasics || section === "profiles"
      ? { title: inBasics ? "" : String(entry.network ?? ""), subtitle: undefined }
      : sectionOf(section).heading(entry, tr("profileEditor.present"));
  return (
    <Card component="article" withBorder radius="lg" padding="md">
      <Stack gap="sm">
        {!inBasics && (
          <Group justify="space-between" align="flex-start" gap="xs" wrap="nowrap">
            <div className="min-w-0 wrap-anywhere">
              <Text fw={600}>{title || tr("profileEditor.array.untitled")}</Text>
              {subtitle && (
                <Text size="sm" c="dimmed">
                  {subtitle}
                </Text>
              )}
            </div>
            <Badge color={COLORS[kind]} variant="light" tt="none" className="shrink-0">
              {tr(`company.revision.kinds.${kind}`)}
            </Badge>
          </Group>
        )}
        {undoes && (
          <Text size="sm" className="rounded-md bg-yellow-100 px-2 py-1 text-yellow-900">
            {tr(`company.revision.undoes.${kind}`)}
          </Text>
        )}
        {fields.map((field) => (
          <Field key={field.path} field={field} whole={kind !== "changed"} />
        ))}
      </Stack>
    </Card>
  );
}

/** What accepting a revision changes, section by section. */
export function RevisionChanges({ sections }: { sections: SectionDiff[] }) {
  const { tr } = useProfileT();
  return (
    <Stack gap="xl">
      {sections.map(({ id, entries, reordered }) => (
        <section key={id}>
          <Title order={2} size="h4" mb="sm">
            {tr(id === "profiles" ? "profileEditor.sections.basics.profiles" : `profileEditor.sections.${id}.title`)}
          </Title>
          <Stack gap="sm">
            {reordered && <Text size="sm">{tr("company.revision.reordered")}</Text>}
            {entries.map((diff, index) => (
              <Entry key={index} section={id} diff={diff} />
            ))}
          </Stack>
        </section>
      ))}
    </Stack>
  );
}
