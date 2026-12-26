import { useState } from "react";
import { notifications } from "@mantine/notifications";
import { ProfileDataService } from "@repo/api-client";
import { useProfileT } from "../../profile-data/i18n";
import { preferenceOf } from "../../preferences/preferences";
import { templateCatalog } from "../api";
import { profilePdfName } from "../model/file-name";
import { resolveChoice } from "../model/print-choice";
import { lookOfProfile } from "../model/profile-look";
import { usePrints } from "../prints-context";

const ARCHIVE_NAME = "CV.zip";

/** Downloads saved profiles as PDFs, each with its own look. The lists have no documents: the whole record is loaded. */
export function useSavedPdf() {
  const { tr, locale } = useProfileT();
  const { printing, print, printAll } = usePrints();
  /** The profile that is being loaded or printed. */
  const [current, setCurrent] = useState<string>();

  const load = async (id: string) => {
    const [record, templates] = await Promise.all([
      ProfileDataService.profileDataControllerFindOne(id),
      templateCatalog(),
    ]);
    const chosen = resolveChoice(templates, lookOfProfile(record) ?? preferenceOf("print"), locale);
    if (!chosen) throw new Error("There are no templates");
    return { fileName: profilePdfName(record), request: { ...chosen.request, data: record.content } };
  };

  const download = async (id: string) => {
    setCurrent(id);
    try {
      const { fileName, request } = await load(id);
      await print(fileName, request);
    } catch {
      notifications.show({ color: "red", message: tr("resumeEditor.pdfFailed") });
    } finally {
      setCurrent(undefined);
    }
  };

  /** Several as one ZIP; `onStart` is called unless the user has too few PDFs left. */
  const downloadAll = (ids: string[], onStart: () => void) =>
    printAll(ids.map((id) => () => load(id)), ARCHIVE_NAME, onStart);

  return { download, downloadAll, busy: printing || current !== undefined, current };
}
