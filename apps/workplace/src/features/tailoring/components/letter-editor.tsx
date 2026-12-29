import { Alert, Button, Group, Stack, Textarea, Title } from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { Check, Copy } from "lucide-react";
import { requestSchema } from "../../profile-data/model/schema";
import { useProfileT } from "../../profile-data/i18n";
import type { Letter } from "../model/letter";
import { projectOf } from "../model/edits";

const textSchema = requestSchema("LetterTextDto").properties?.text ?? {};

type Props = {
  letter: Letter;
  /** What the user has made of the text, saved or not. */
  text: string;
  onText: (text: string) => void;
  saving: boolean;
  onSave: () => void;
  onAnother: () => void;
  onDelete: () => void;
};

/** A letter to read, change and copy. */
export function LetterEditor({ letter, text, onText, saving, onSave, onAnother, onDelete }: Props) {
  const { tr } = useProfileT();
  const clipboard = useClipboard();
  const changed = text !== letter.text;
  const blank = text.trim() === "";
  return (
    <Stack gap="md">
      <Title order={2} size="h3" className="[overflow-wrap:anywhere]">
        {projectOf(letter) || tr("letter.untitled")}
      </Title>
      <Alert color="orange">
        {tr("letter.check")}
        {letter.toCheck.length > 0 && ` ${tr("letter.notInProfile", { names: letter.toCheck.join(", ") })}`}
      </Alert>
      <Textarea
        label={tr("letter.text")}
        autosize
        minRows={12}
        maxLength={textSchema.maxLength}
        value={text}
        onChange={(event) => onText(event.currentTarget.value)}
      />
      {clipboard.error && <Alert color="orange">{tr("letter.copyFailed")}</Alert>}
      <Group gap="sm">
        <Button
          leftSection={clipboard.copied ? <Check size={16} /> : <Copy size={16} />}
          disabled={blank}
          onClick={() => {
            clipboard.copy(text);
            // What was sent is what is found here later
            if (changed && !saving) onSave();
          }}
        >
          {tr(clipboard.copied ? "letter.copied" : "letter.copy")}
        </Button>
        <Button variant="default" disabled={!changed || blank} loading={saving} onClick={onSave}>
          {tr("letter.save")}
        </Button>
        <Button variant="default" onClick={onAnother}>
          {tr("letter.another")}
        </Button>
        <Button variant="subtle" color="red" onClick={onDelete}>
          {tr("letter.delete")}
        </Button>
      </Group>
    </Stack>
  );
}
