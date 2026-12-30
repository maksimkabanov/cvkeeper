import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import en from "../../../locales/en.json";
import { CompanyContext, type CompanyContextValue } from "../../company/use-company";
import { resolveSettings, type CatalogTemplate } from "../model/settings";
import { TemplateSettings } from "./template-settings";

const template = { id: "classic", settings: { showPhoto: true } } as unknown as CatalogTemplate;

describe("TemplateSettings", () => {
  it.each([
    ["offers the photo", false, true],
    ["does not offer a photo that is cut from the resume", true, false],
  ])("%s", (_name, withoutPhoto, offered) => {
    const html = renderToString(
      <I18nProvider initialLocale="en" initialDictionary={en} loadDictionary={async () => en}>
        <MantineProvider>
          <CompanyContext.Provider value={{} as CompanyContextValue}>
            <TemplateSettings
              template={template}
              shown={resolveSettings(template, {}, "en")}
              content={undefined}
              withoutPhoto={withoutPhoto}
              onChange={() => {}}
            />
          </CompanyContext.Provider>
        </MantineProvider>
      </I18nProvider>,
    );
    expect(html.includes(en.resumeEditor.showPhoto)).toBe(offered);
  });
});
