import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { CompanyContext, type CompanyContextValue } from "../features/company/use-company";
import { QueryProvider } from "../features/queries/query-provider";
import en from "../locales/en.json";
import { OffersPage } from "./offers";

const render = (company: Pick<CompanyContextValue, "manages" | "checking">) =>
  renderToString(
    <MantineProvider>
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <MemoryRouter>
            <CompanyContext.Provider value={company as CompanyContextValue}>
              <OffersPage />
            </CompanyContext.Provider>
          </MemoryRouter>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );

describe("OffersPage", () => {
  it.each(["loading", "failed", "done"] as const)(
    "says nothing of offers to who manages no company, with the check %s",
    (checking) => {
      expect(render({ manages: false, checking })).not.toMatch(/offer|company/i);
    },
  );

  it("is there for a manager", () => {
    expect(render({ manages: true, checking: "done" })).toContain(en.company.offers.title);
  });
});
