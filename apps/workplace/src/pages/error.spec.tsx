import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import en from "../locales/en.json";
import { ErrorPage } from "./error";

describe("ErrorPage", () => {
  it("explains and offers ways out", () => {
    const html = renderToString(
      <MantineProvider>
        <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
          <MemoryRouter basename="/workplace" initialEntries={["/workplace/templates"]}>
            <ErrorPage />
          </MemoryRouter>
        </I18nProvider>
      </MantineProvider>,
    );

    for (const text of Object.values(en.errorPage)) {
      expect(html).toContain(text);
    }
    expect(html).toContain('href="/workplace/profiles"');
  });
});
