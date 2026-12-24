import { useState, type FormEvent } from "react";
import { Alert, Button, Stack, Text, TextInput } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { CompanyResumesService } from "@repo/api-client";
import { useProfileT } from "../profile-data/i18n";
import type { ClientName } from "./use-anonymous-resume";

/** As the api allows. */
const NAME_MAX_LENGTH = 200;
const SHOWN_AS_MAX_LENGTH = 100;

/** The user must look at the pages: names inside texts cannot be found for sure. */
export function CheckNames() {
  const { tr } = useProfileT();
  return (
    <Alert color="yellow" title={tr("company.anonymous.checkTitle")}>
      {tr("company.anonymous.checkText")}
    </Alert>
  );
}

/** What clients read instead of the companies of a resume. Each field is saved when it is left, for the whole company. */
export function ClientNames({ names, onSaved }: { names: ClientName[]; onSaved: () => void }) {
  const { tr } = useProfileT();
  /** Shown also when the resume does not have them, or an added word would vanish. */
  const [added, setAdded] = useState<ClientName[]>([]);
  const [word, setWord] = useState("");
  const [shownAs, setShownAs] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (change: ClientName): Promise<boolean> => {
    setBusy(true);
    try {
      await CompanyResumesService.anonymousResumesControllerSetClientNames({ names: [change] });
      onSaved();
      return true;
    } catch {
      notifications.show({ color: "red", message: tr("company.names.failed") });
      return false;
    } finally {
      setBusy(false);
    }
  };
  const add = async (event: FormEvent) => {
    event.preventDefault();
    const change = { name: word.trim(), shownAs: shownAs.trim() };
    if (!(await save(change))) return;
    setAdded((current) => [...current.filter(({ name }) => name !== change.name), change]);
    setWord("");
    setShownAs("");
  };
  const known = new Set(names.map(({ name }) => name.toLowerCase()));
  const shown = [...names, ...added.filter(({ name }) => !known.has(name.toLowerCase()))];

  return (
    <Stack gap="sm">
      <div>
        <Text fw={600} size="sm">
          {tr("company.names.title")}
        </Text>
        <Text size="sm" c="dimmed">
          {tr("company.names.hint")}
        </Text>
      </div>
      {shown.map((name) => (
        <NameField key={`${name.name} ${name.shownAs}`} value={name} onSave={save} />
      ))}
      <form onSubmit={(event) => void add(event)}>
        <Stack gap="xs">
          <Text fw={500} size="sm">
            {tr("company.names.another")}
          </Text>
          <TextInput
            aria-label={tr("company.names.word")}
            placeholder={tr("company.names.word")}
            maxLength={NAME_MAX_LENGTH}
            value={word}
            onChange={(event) => setWord(event.currentTarget.value)}
          />
          <TextInput
            aria-label={tr("company.names.shownAs")}
            placeholder={tr("company.names.shownAs")}
            maxLength={SHOWN_AS_MAX_LENGTH}
            value={shownAs}
            onChange={(event) => setShownAs(event.currentTarget.value)}
          />
          <Button
            type="submit"
            variant="default"
            loading={busy}
            disabled={!word.trim() || !shownAs.trim()}
            className="self-start"
          >
            {tr("company.names.add")}
          </Button>
        </Stack>
      </form>
    </Stack>
  );
}

function NameField({
  value,
  onSave,
}: {
  value: ClientName;
  onSave: (change: ClientName) => Promise<boolean>;
}) {
  const { tr } = useProfileT();
  const [typed, setTyped] = useState(value.shownAs);
  const save = () => {
    const shownAs = typed.trim();
    if (shownAs !== value.shownAs) void onSave({ name: value.name, shownAs });
  };
  return (
    <TextInput
      label={value.name}
      placeholder={tr("company.names.leftOut")}
      maxLength={SHOWN_AS_MAX_LENGTH}
      value={typed}
      onChange={(event) => setTyped(event.currentTarget.value)}
      onBlur={save}
      onKeyDown={(event) => {
        if (event.key === "Enter") save();
      }}
    />
  );
}
