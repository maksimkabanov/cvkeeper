import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { PersonCard } from "../features/company/people/person-card";
import type { FoundPerson } from "../features/company/people/search";
import { CompanyContext, type CompanyContextValue } from "../features/company/use-company";
import { QueryProvider } from "../features/queries/query-provider";
import en from "../locales/en.json";
import { PeopleSearchPage } from "./people-search";

const render = (
  page: React.ReactNode,
  company: Pick<CompanyContextValue, "manages" | "checking"> = { manages: true, checking: "done" },
  address = "/",
) =>
  renderToString(
    <MantineProvider>
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <MemoryRouter initialEntries={[address]}>
            <CompanyContext.Provider value={company as CompanyContextValue}>{page}</CompanyContext.Provider>
          </MemoryRouter>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  ).replace(/<!-- -->/g, "");

describe("PeopleSearchPage", () => {
  it.each(["loading", "failed", "done"] as const)(
    "says nothing of people to who manages no company, with the check %s",
    (checking) => {
      expect(render(<PeopleSearchPage />, { manages: false, checking })).not.toMatch(/people|company/i);
    },
  );

  it("shows a manager the search of the address", () => {
    const html = render(<PeopleSearchPage />, undefined, "/?skill=Go&years=3&title=Backend");
    for (const value of ["Go", "3", "Backend"]) expect(html).toContain(`value="${value}"`);
  });
});

describe("PersonCard", () => {
  const person: FoundPerson = {
    employee: { id: "e1", fullName: "Ada Lovelace" },
    profiles: [
      {
        id: "p1",
        title: "Resume",
        project: "",
        name: "Ada",
        label: "Backend developer",
        updatedAt: "",
        language: { language: "English", fluency: "C1" },
        skills: [
          {
            name: "Go",
            months: 38,
            entries: [
              { section: "work", name: "Bank", position: "Developer", startDate: "2020-01", endDate: null },
              { section: "projects", name: null, position: null, startDate: null, endDate: "2021" },
            ],
          },
          { name: "Redis", months: 0, entries: [] },
        ],
      },
      { id: "p2", title: "Short", project: "", name: null, label: null, updatedAt: "", language: null, skills: [] },
    ],
  };

  it("names the person, leads to their profiles and tells where the years come from", () => {
    const text = render(<PersonCard person={person} chosen={false} onChoose={undefined} />);
    for (const part of [
      "Ada Lovelace",
      "Backend developer · Resume",
      "English: C1",
      "3 years 2 months",
      "Developer, Bank",
      "Jan 2020 – now",
      en.company.search.notCounted,
      en.company.search.onlyListed,
      'href="/profiles/p1"',
      'href="/profiles/p2"',
    ]) {
      expect(text).toContain(part);
    }
  });
});
