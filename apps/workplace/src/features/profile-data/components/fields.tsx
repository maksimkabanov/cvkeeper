import { useMemo, useState, type ClipboardEvent } from "react";
import {
  Avatar,
  Button,
  Group,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { ImageUp, Link2, Trash2 } from "lucide-react";
import {
  PHOTO_ACCEPT,
  PhotoError,
  photoToDataUrl,
  type PhotoProblem,
} from "../model/image";
import { PickFile } from "../../../components/pick-file";
import { normalizeDateInput } from "../model/dates";
import { splitListItems } from "../model/lines";
import { schemaAt } from "../model/schema";
import { isStoredPhoto } from "../model/stored-photo";
import type { Path } from "../model/types";
import { useProfileT } from "../i18n";
import { ArrayEditor } from "./array-editor";
import { fieldMark } from "./focus-field";
import { useResumeField } from "./resume-form";

/**
 * Hints go under the input, so fields side by side stay aligned whether
 * or not they have a hint.
 */
export const HINT_BELOW: ("label" | "input" | "description" | "error")[] = [
  "label",
  "input",
  "description",
  "error",
];

type FieldProps = {
  path: Path;
  label: string;
  description?: string;
  placeholder?: string;
};

/** Shows `used / max` once the text gets close to its limit. */
function Counter({ length, max }: { length: number; max?: number }) {
  if (max === undefined || length < max * 0.8) return null;
  return (
    <Text size="xs" c={length >= max ? "orange" : "dimmed"} ta="right" mt={2}>
      {length} / {max}
    </Text>
  );
}

/** The issue of a field, hidden while the user types. */
function useShownError(path: Path) {
  const { issueText } = useProfileT();
  const { issue, value } = useResumeField(path);
  const [focused, setFocused] = useState<{ on: unknown }>();
  const typing = focused !== undefined && focused.on !== value;
  return {
    error: issue && !typing ? issueText(issue) : undefined,
    onFocus: () => setFocused({ on: value }),
    onBlur: () => setFocused(undefined),
  };
}

/** One-line text: names, titles, emails, URLs, dates. */
export function TextField({
  path,
  label,
  description,
  placeholder,
  normalize,
  onChange,
}: FieldProps & {
  /** Rewrites the value when the user leaves the field; `undefined` clears it. */
  normalize?: (value: string) => string | undefined;
  /** Stores a new value instead of writing it at `path`, e.g. with other changes. */
  onChange?: (value: string | undefined) => void;
}) {
  const resumeField = useResumeField<string>(path);
  const field = onChange ? { ...resumeField, set: onChange } : resumeField;
  const schema = schemaAt(path);
  const shown = useShownError(path);
  const value = field.value ?? "";
  const example = typeof schema?.example === "string" ? schema.example : undefined;

  return (
    <div {...fieldMark(path)}>
      <TextInput
        label={label}
        description={description}
        inputWrapperOrder={HINT_BELOW}
        placeholder={placeholder ?? example}
        value={value}
        onChange={(event) => field.set(event.currentTarget.value)}
        maxLength={schema?.maxLength}
        type={schema?.format === "email" ? "email" : schema?.format === "uri" ? "url" : "text"}
        {...shown}
        onBlur={() => {
          shown.onBlur();
          if (normalize && value) {
            const next = normalize(value);
            if (next !== value) field.set(next);
          }
        }}
      />
      <Counter length={value.length} max={schema?.maxLength} />
    </div>
  );
}

/** Multi-line text that grows with its content: summaries, descriptions. */
export function LongTextField({
  path,
  label,
  description,
  placeholder,
  minRows = 3,
  onPaste,
}: FieldProps & {
  minRows?: number;
  onPaste?: (event: ClipboardEvent<HTMLTextAreaElement>) => void;
}) {
  const field = useResumeField<string>(path);
  const schema = schemaAt(path);
  const shown = useShownError(path);
  const value = field.value ?? "";

  return (
    <div {...fieldMark(path)}>
      <Textarea
        label={label}
        description={description}
        inputWrapperOrder={HINT_BELOW}
        placeholder={placeholder}
        value={value}
        onChange={(event) => field.set(event.currentTarget.value)}
        onPaste={onPaste}
        maxLength={schema?.maxLength}
        autosize
        minRows={minRows}
        maxRows={16}
        {...shown}
      />
      <Counter length={value.length} max={schema?.maxLength} />
    </div>
  );
}

/** `YYYY-MM-DD`, `YYYY-MM` or `YYYY`, as JSON Resume dates are. */
export function DateField(props: FieldProps) {
  const { tr } = useProfileT();
  return (
    <TextField
      {...props}
      description={props.description ?? tr("profileEditor.hints.date")}
      normalize={normalizeDateInput}
    />
  );
}

/** ISO 3166-1 alpha-2 code with the country name next to it. */
export function CountryField({ path, label }: FieldProps) {
  const { tr, locale } = useProfileT();
  const field = useResumeField<string>(path);
  const shown = useShownError(path);
  const value = field.value ?? "";

  const names = useMemo(() => {
    try {
      return new Intl.DisplayNames([locale], { type: "region" });
    } catch {
      return undefined;
    }
  }, [locale]);

  let country: string | undefined;
  if (/^[A-Za-z]{2}$/.test(value)) {
    try {
      const name = names?.of(value.toUpperCase());
      country = name && name !== value.toUpperCase() ? name : undefined;
    } catch {
      country = undefined;
    }
  }

  return (
    <TextInput
      wrapperProps={fieldMark(path)}
      label={label}
      description={country ?? tr("profileEditor.hints.countryCode")}
      inputWrapperOrder={HINT_BELOW}
      placeholder="US"
      value={value}
      onChange={(event) => field.set(event.currentTarget.value.toUpperCase())}
      maxLength={2}
      {...shown}
    />
  );
}

/**
 * A photo: uploaded files are shrunk in the browser and stored in the
 * resume as a base64 data URL; a link to an image is accepted too.
 */
export function ImageField({ path, label }: FieldProps) {
  const { tr } = useProfileT();
  const field = useResumeField<string>(path);
  const shown = useShownError(path);
  const maxLength = schemaAt(path)?.maxLength ?? 0;
  const value = field.value ?? "";
  const isData = value.startsWith("data:") || isStoredPhoto(value);
  const [linkMode, setLinkMode] = useState(value !== "" && !isData);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();

  const upload = async (file: File) => {
    setBusy(true);
    setProblem(undefined);
    try {
      field.set(await photoToDataUrl(file, maxLength));
      setLinkMode(false);
    } catch (error) {
      const problem: PhotoProblem =
        error instanceof PhotoError ? error.problem : { kind: "unreadable" };
      if (!(error instanceof PhotoError)) console.error(error);
      setProblem(tr(`profileEditor.photo.problems.${problem.kind}`, problem));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Stack gap={6} {...fieldMark(path)}>
      <Text size="sm" fw={500}>
        {label}
      </Text>
      <Group gap="md" align="center" wrap="nowrap">
        <Avatar src={value || null} size={88} radius="md" />
        <Stack gap={6}>
          <Group gap="xs">
            <PickFile onPick={upload} accept={PHOTO_ACCEPT}>
              {(props) => (
                <Button
                  {...props}
                  size="xs"
                  variant="light"
                  leftSection={<ImageUp size={14} />}
                  loading={busy}
                >
                  {value ? tr("profileEditor.photo.replace") : tr("profileEditor.photo.upload")}
                </Button>
              )}
            </PickFile>
            <Button
              size="xs"
              variant="subtle"
              color="gray"
              leftSection={<Link2 size={14} />}
              onClick={() => setLinkMode((current) => !current)}
            >
              {tr("profileEditor.photo.link")}
            </Button>
            {value && (
              <Button
                size="xs"
                variant="subtle"
                color="red"
                leftSection={<Trash2 size={14} />}
                onClick={() => {
                  field.set(undefined);
                  setProblem(undefined);
                }}
              >
                {tr("profileEditor.photo.remove")}
              </Button>
            )}
          </Group>
          <Text size="xs" c={problem ? "red" : "dimmed"}>
            {problem ?? tr("profileEditor.photo.hint")}
          </Text>
        </Stack>
      </Group>
      {linkMode && (
        <TextInput
          placeholder="https://example.com/photo.jpg"
          value={isData ? "" : value}
          onChange={(event) => field.set(event.currentTarget.value)}
          type="url"
          {...shown}
        />
      )}
    </Stack>
  );
}

/** Sentences such as highlights: sortable rows of growing text areas. */
export function StringListField({
  path,
  label,
  description,
  addLabel,
  placeholder,
}: FieldProps & { addLabel: string }) {
  const { tr } = useProfileT();
  const list = useResumeField<string[]>(path);

  /** A pasted list, e.g. bullets copied from a resume, becomes several items. */
  const pasteInto = (index: number) => (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const pasted = event.clipboardData.getData("text");
    const parts = splitListItems(pasted);
    if (parts.length <= 1 && parts[0] === pasted.trim()) return;

    event.preventDefault();
    const items = list.value ?? [];
    const current = items[index] ?? "";
    const { selectionStart, selectionEnd } = event.currentTarget;
    const composed =
      current.slice(0, selectionStart) + pasted + current.slice(selectionEnd);
    const next = [...items];
    next.splice(index, 1, ...splitListItems(composed));
    list.set(next);
  };

  return (
    <Stack gap={4}>
      <Text size="sm" fw={500}>
        {label}
      </Text>
      {description && (
        <Text size="xs" c="dimmed">
          {description}
        </Text>
      )}
      <ArrayEditor<string>
        path={path}
        createItem={() => ""}
        addLabel={addLabel}
        emptyText={tr("profileEditor.array.emptyList")}
        renderItem={(index) => (
          <LongTextField
            path={[...path, index]}
            label=""
            placeholder={placeholder}
            minRows={1}
            onPaste={pasteInto(index)}
          />
        )}
      />
    </Stack>
  );
}
