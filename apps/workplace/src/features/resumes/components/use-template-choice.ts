import { useCallback, useEffect, useState } from "react";
import { useProfileT } from "../../profile-data/i18n";
import { templateCatalog } from "../api";
import { loadPrintChoice, savePrintChoice, type PrintChoice } from "../model/print-choice";
import {
  resolveSettings,
  resumeLanguageOf,
  settingsToSave,
  type CatalogTemplate,
  type ResumeSettings,
} from "../model/settings";

/**
 * The template and settings the user printed with last, kept for the next
 * time. While not `active` another part of the page may change them; they are read again after.
 */
export function useTemplateChoice(active = true) {
  const { locale } = useProfileT();
  const [templates, setTemplates] = useState<CatalogTemplate[]>();
  const [failed, setFailed] = useState(false);
  const [choice, setChoice] = useState<PrintChoice>(loadPrintChoice);

  const load = useCallback(() => {
    setFailed(false);
    templateCatalog().then(setTemplates, () => setFailed(true));
  }, []);

  useEffect(load, [load]);

  useEffect(() => {
    if (active) setChoice(loadPrintChoice());
  }, [active]);

  const choose = (next: PrintChoice) => {
    setChoice(next);
    savePrintChoice(next);
  };

  // A stored template may be gone from the catalog.
  const template = templates?.find((t) => t.id === choice.templateId) ?? templates?.[0];
  const shown = template && resolveSettings(template, choice.settings, resumeLanguageOf(locale));

  return {
    failed,
    retry: load,
    /** Undefined until the catalog is loaded. */
    chosen: templates &&
      template &&
      shown && {
        templates,
        template,
        /** Every setting with the value the page shows. */
        shown,
        /** What the renderer takes. */
        request: {
          templateId: template.id,
          settings: { ...settingsToSave(template, choice.settings), language: shown.language },
        },
      },
    chooseTemplate: (templateId: string) => choose({ ...choice, templateId }),
    chooseSetting: <K extends keyof ResumeSettings>(key: K, value: ResumeSettings[K]) =>
      choose({ ...choice, settings: { ...choice.settings, [key]: value } }),
  };
}
