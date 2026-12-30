import { useState, type FormEvent } from "react";
import { Alert, Button, Stack, Text, TextInput } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation } from "@tanstack/react-query";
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

  const saving = {
    mutationFn: (change: ClientName) =>
      CompanyResumesService.anonymousResumesControllerSetClientNames({ names: [change] }),
    onError: () => notifications.show({ color: "red", message: tr("company.names.failed") }),
  };
  const { mutate: save, isPending: changing } = useMutation({ ...saving, onSuccess: onSaved });
  const { mutate: add, isPending: adding } = useMutation({
    ...saving,
    onSuccess: (_, change) => {
      onSaved();
      setAdded((current) => [...current.filter(({ name }) => name !== change.name), change]);
      setWord("");
      setShownAs("");
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    add({ name: word.trim(), shownAs: shownAs.trim() });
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
      <form onSubmit={submit}>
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
            loading={changing || adding}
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
  onSave: (change: ClientName) => void;
}) {
  const { tr } = useProfileT();
  const [typed, setTyped] = useState(value.shownAs);
  const save = () => {
    const shownAs = typed.trim();
    if (shownAs !== value.shownAs) onSave({ name: value.name, shownAs });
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
