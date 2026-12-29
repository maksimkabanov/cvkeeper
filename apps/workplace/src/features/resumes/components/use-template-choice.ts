import { useCallback, useEffect, useState } from "react";
import { useProfileT } from "../../profile-data/i18n";
import { preferenceOf, setPreference } from "../../preferences/preferences";
import { templateCatalog } from "../api";
import { resolveChoice, type PrintChoice } from "../model/print-choice";
import type { CatalogTemplate, ResumeSettings } from "../model/settings";

/**
 * The template and settings the user printed with last, kept for the next
 * time. While not `active` another part of the page may change them; they are read again after.
 */
export function useTemplateChoice(active = true) {
  const [choice, setChoice] = useState<PrintChoice>(() => preferenceOf("print"));

  useEffect(() => {
    if (active) setChoice(preferenceOf("print"));
  }, [active]);

  return useLook(choice, (next) => {
    setChoice(next);
    setPreference("print", next);
  });
}

/**
 * The look of a profile: the one chosen for it, or the last one the user chose anywhere, which a new profile starts
 * with. A choice goes to `onChoose`, to be saved with the profile.
 */
export function useProfileLook(own: PrintChoice | undefined, onChoose: (next: PrintChoice) => void) {
  return useLook(own ?? preferenceOf("print"), (next) => {
    onChoose(next);
    setPreference("print", next);
  });
}

/** What a choice means with the templates of the catalog, and the ways to change it. */
export function useLook(choice: PrintChoice, choose: (next: PrintChoice) => void) {
  const { locale } = useProfileT();
  const [templates, setTemplates] = useState<CatalogTemplate[]>();
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    templateCatalog().then(setTemplates, () => setFailed(true));
  }, []);

  useEffect(load, [load]);

  return {
    failed,
    retry: load,
    /** Undefined until the catalog is loaded. */
    chosen: templates && resolveChoice(templates, choice, locale),
    /** What the renderer takes for the same look with another template. */
    requestWith: (templateId: string) => templates && resolveChoice(templates, { ...choice, templateId }, locale)?.request,
    chooseTemplate: (templateId: string) => choose({ ...choice, templateId }),
    chooseSetting: <K extends keyof ResumeSettings>(key: K, value: ResumeSettings[K]) =>
      choose({ ...choice, settings: { ...choice.settings, [key]: value } }),
  };
}
