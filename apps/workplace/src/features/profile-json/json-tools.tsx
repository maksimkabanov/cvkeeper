import { Menu, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import type { Locale } from "@repo/i18n";
import { Download, FileJson, FileUp } from "lucide-react";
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
