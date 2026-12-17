import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import en from "../locales/en.json";
import es from "../locales/es.json";
import ru from "../locales/ru.json";
import { ErrorPage } from "./error";

const resources = { en, es, ru };

describe("ErrorPage", () => {
  it.each(["en", "es", "ru"] as const)("explains and offers ways out in %s", (locale) => {
    const html = renderToString(
      <MantineProvider>
        <I18nProvider resources={resources} initialLocale={locale}>
          <MemoryRouter basename="/workplace" initialEntries={["/workplace/templates"]}>
            <ErrorPage />
          </MemoryRouter>
        </I18nProvider>
      </MantineProvider>,
    );

    for (const text of Object.values(resources[locale].errorPage)) {
      expect(html).toContain(text);
    }
    expect(html).toContain('href="/workplace/profiles"');
  });
});
