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

/** Downloads saved profiles as PDFs, each with its own look. The lists have no documents: the whole record is loaded. */
export function useSavedPdf() {
  const { tr, locale } = useProfileT();
  const { printing, print } = usePrints();
  /** The profile that is being loaded or printed. */
  const [current, setCurrent] = useState<string>();

  const download = async (id: string) => {
    setCurrent(id);
    try {
      const [record, templates] = await Promise.all([
        ProfileDataService.profileDataControllerFindOne(id),
        templateCatalog(),
      ]);
      const chosen = resolveChoice(templates, lookOfProfile(record) ?? preferenceOf("print"), locale);
      if (!chosen) throw new Error("There are no templates");
      await print(profilePdfName(record), { ...chosen.request, data: record.content });
    } catch {
      notifications.show({ color: "red", message: tr("resumeEditor.pdfFailed") });
    } finally {
      setCurrent(undefined);
    }
  };

  return { download, busy: printing || current !== undefined, current };
}
