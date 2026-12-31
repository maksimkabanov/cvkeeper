import { ActionIcon, Menu, Text, Tooltip } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import type { Locale } from "@repo/i18n";
import { CodeXml, Download, FileJson, FileUp } from "lucide-react";
import type { JsonMode } from "../profile-data/components/json-mode";
import { withCompactPhoto } from "../profile-data/model/image";
import { withPhotoItself } from "../profile-data/photo-itself";
import type { ImportedDocument } from "../profile-data/model/transfer";
import type { JsonResume } from "../profile-data/model/types";
import { jsonTexts, useJsonTexts } from "./i18n";
import { parseResumeFile, resumeFile } from "./model/files";

/*
 * Everything the pages show of JSON of a profile. Loaded only for an account that was given it: see `useJsonTools`.
 */

export { jsonTexts, FileJson as JsonIcon };

/** What a file picker takes, as `accept` of an input. */
export const JSON_FILES = "application/json,.json";

/** Reads a JSON Resume file chosen by the user. Tells when nothing can be imported from it, and gives `null` then. */
export async function readJsonFile(file: File, locale: Locale): Promise<ImportedDocument | null> {
  const text = jsonTexts(locale);
  const result = parseResumeFile(await file.text());
  if (result.status === "ok") return result;
  modals.open({
    title: text("import.failedTitle"),
    children: <Text size="sm">{text(`import.${result.status}`)}</Text>,
  });
  return null;
}

/** The file a profile is exported to, with the photo in a size other programs take. */
export async function exportedFile(title: string, content: JsonResume): Promise<{ name: string; blob: Blob }> {
  const { fileName, text } = resumeFile(title, await withCompactPhoto(await withPhotoItself(content)));
  return { name: fileName, blob: new Blob([text], { type: "application/json" }) };
}

/** The editor, which brings CodeMirror along: only for who opens it. Tells when it cannot be loaded. */
export async function loadJsonEditor(locale: Locale) {
  try {
    return (await import("./json-editor")).JsonEditor;
  } catch {
    notifications.show({ color: "red", message: jsonTexts(locale)("editor.loadFailed") });
    return undefined;
  }
}

export function ImportItem({ onClick }: { onClick: () => void }) {
  const text = useJsonTexts();
  return (
    <Menu.Item leftSection={<FileUp size={14} />} onClick={onClick}>
      {text("menu.import")}
    </Menu.Item>
  );
}

export function ExportItem({ onClick }: { onClick: () => void }) {
  const text = useJsonTexts();
  return (
    <Menu.Item leftSection={<Download size={14} />} onClick={onClick}>
      {text("menu.export")}
    </Menu.Item>
  );
}

/** The same as `JsonModeButton`, in the menu of a card. */
export function EditItem({ mode }: { mode: JsonMode }) {
  const text = useJsonTexts();
  return (
    <>
      <Menu.Divider />
      <Menu.Item leftSection={<CodeXml size={14} />} onClick={mode.open} disabled={mode.busy || mode.loading}>
        {text("editor.edit")}
      </Menu.Item>
    </>
  );
}

/** The quiet `</>` button that opens the JSON editor. */
export function JsonModeButton({ mode, size = "sm" }: { mode: JsonMode; size?: "sm" | "md" }) {
  const label = useJsonTexts()("editor.edit");
  return (
    <Tooltip label={label} openDelay={400} withArrow>
      <ActionIcon
        variant="subtle"
        color="gray"
        size={size}
        onClick={mode.open}
        loading={mode.loading}
        disabled={mode.busy}
        aria-label={label}
        className="opacity-60 hover:opacity-100 focus-visible:opacity-100 data-disabled:bg-transparent data-disabled:opacity-30"
      >
        <CodeXml size={size === "md" ? 17 : 15} />
      </ActionIcon>
    </Tooltip>
  );
}
