import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { CompanyContext, type CompanyContextValue } from "../features/company/use-company";
import { OfferContext } from "../features/plans/offer-context";
import { LinksContext, type ResumeLinksContext } from "../features/resume-links/links-context";
import { QueryProvider } from "../features/queries/query-provider";
import en from "../locales/en.json";
import { EmployeesPage } from "./employees";

const ada = { id: "1", fullName: "Ada Lovelace", email: "ada@example.com", createdAt: "", profiles: 3, hasAccount: false, manages: false };

const render = (company: Partial<CompanyContextValue>) => {
  const value: CompanyContextValue = {
    status: undefined,
    checking: "done",
    setCompany: vi.fn(),
    reload: vi.fn(),
    manages: false,
    mayEdit: true,
    onlyReads: false,
    employees: undefined,
    employeesFailed: false,
    loadEmployees: vi.fn(),
    changeEmployees: vi.fn(),
    namedBrand: undefined,
    latestNamedBrand: vi.fn(),
    reloadNamedBrand: vi.fn(),
    ...company,
  };
  return renderToString(
    <MantineProvider>
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <MemoryRouter>
            <CompanyContext.Provider value={value}>
              <LinksContext.Provider value={{ reload: vi.fn() } as unknown as ResumeLinksContext}>
                <OfferContext.Provider value={{ offerPlans: vi.fn() }}>
                  <EmployeesPage />
                </OfferContext.Provider>
              </LinksContext.Provider>
            </CompanyContext.Provider>
          </MemoryRouter>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  ).replace(/<!-- -->/g, "");
};

describe("EmployeesPage", () => {
  it.each(["loading", "failed", "done"] as const)(
    "says nothing of employees to who manages no company, with the check %s",
    (checking) => {
      expect(render({ checking })).not.toMatch(/employee|company/i);
    },
  );

  it("shows a manager the employees and how many of the limit they are", () => {
    const html = render({ manages: true, employees: { items: [ada], nextCursor: null, total: 1, limit: 25 } });
    for (const text of ["Added: 1 of 25", "Ada Lovelace", "Profiles: 3 · ada@example.com"]) {
      expect(html).toContain(text);
    }
  });

  it("offers to add the first one", () => {
    const html = render({ manages: true, employees: { items: [], nextCursor: null, total: 1, limit: 25 } });
    expect(html).toContain(en.company.employees.empty);
    for (const text of [en.company.employees.add, 'href="/employees/upload"', 'href="/employees/import"']) {
      expect(html).toContain(text);
    }
  });

  it("has the search by skills and every way to add over the list", () => {
    const html = render({ manages: true, employees: { items: [ada], nextCursor: null, total: 1, limit: 25 } });
    for (const text of ['href="/employees/search"', en.company.employees.add, en.company.employees.addMore]) {
      expect(html).toContain(text);
    }
  });
});
