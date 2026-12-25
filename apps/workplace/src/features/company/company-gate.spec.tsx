import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import en from "../../locales/en.json";
import { KnownRole } from "./company-gate";
import { accessOf, CompanyContext, type CompanyContextValue, type CompanyStatus } from "./use-company";

const render = (
  ofCompany: boolean,
  status: CompanyStatus | undefined,
  checking: "loading" | "failed" | "done",
) =>
  renderToString(
    <MantineProvider>
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <MemoryRouter>
          <CompanyContext.Provider
            value={{ status, checking, ...accessOf(ofCompany, status) } as CompanyContextValue}
          >
            <KnownRole>the profiles</KnownRole>
          </CompanyContext.Provider>
        </MemoryRouter>
      </I18nProvider>
    </MantineProvider>,
  );

describe("KnownRole", () => {
  it("does not take a manager for a reader while the role is not known", () => {
    expect(render(true, undefined, "loading")).not.toContain("the profiles");
    const failed = render(true, undefined, "failed");
    expect(failed).not.toContain("the profiles");
    expect(failed).toContain(en.profiles.retry);
  });

  it.each([
    ["a person, whatever the answer", false, undefined, "failed"],
    ["an account of a company", true, { enabled: true }, "done"],
  ] as const)("lets in %s", (_, ofCompany, status, checking) => {
    expect(render(ofCompany, status, checking)).toContain("the profiles");
  });
});
