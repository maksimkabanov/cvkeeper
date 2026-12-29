import { useState } from "react";
import { Button, Group, TagsInput, TextInput } from "@mantine/core";
import { useProfileT } from "../profile-data/i18n";
import { Modal } from "../windows/windows";

/** Limits of the api (`skills.dto.ts`). */
const SKILL_NAME_MAX = 100;
const GROUP_NAME_MAX = 200;
const ADDED_MAX = 50;

export type Asked = {
  title: string;
  /** One name of a skill or a group, or many skills at once. */
  kind: "skill" | "group" | "skills";
  start?: string;
  /** Skills to choose from beside new ones. */
  known?: string[];
  /** Resolves to a text of what went wrong. */
  save: (names: string[]) => Promise<string | undefined>;
};

/** Asks for a name of a skill or a group, or for skills to add. Give it a new `key` for each question. */
export function NameWindow({ asked, opened, onClose }: { asked: Asked; opened: boolean; onClose: () => void }) {
  const { tr } = useProfileT();
  const [names, setNames] = useState(asked.start ? [asked.start] : []);
  /** Typed, but not yet one of the names. */
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const many = asked.kind === "skills";
  const all = [...names, ...(many ? draft.split(",") : [])].map((name) => name.trim()).filter(Boolean);

  const save = async () => {
    setSaving(true);
    const problem = await asked.save([...new Set(all)]);
    setSaving(false);
    setError(problem);
    if (!problem) onClose();
  };

  return (
    <Modal opened={opened} onClose={onClose} title={asked.title} closeButtonProps={{ "aria-label": tr("skills.close") }}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (all.length > 0 && !saving) void save();
        }}
      >
        {many ? (
          <TagsInput
            data-autofocus
            label={tr("skills.names")}
            description={tr("skills.namesHint")}
            data={asked.known}
            value={names}
            onChange={setNames}
            searchValue={draft}
            onSearchChange={setDraft}
            maxTags={ADDED_MAX}
            maxLength={SKILL_NAME_MAX}
            error={error}
          />
        ) : (
          <TextInput
            data-autofocus
            label={tr("skills.name")}
            value={names[0] ?? ""}
            onChange={(event) => setNames([event.currentTarget.value])}
            maxLength={asked.kind === "skill" ? SKILL_NAME_MAX : GROUP_NAME_MAX}
            error={error}
          />
        )}
        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={onClose}>
            {tr("skills.cancel")}
          </Button>
          <Button type="submit" loading={saving} disabled={all.length === 0}>
            {tr("skills.save")}
          </Button>
        </Group>
      </form>
    </Modal>
  );
}
