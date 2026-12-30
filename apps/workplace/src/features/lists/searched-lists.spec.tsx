// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { OffersService, VacanciesService } from "@repo/api-client";
import { I18nProvider } from "@repo/i18n";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "../../locales/en.json";
import { VacanciesPage } from "../../pages/vacancies";
import { OfferList } from "../company/offers/offer-list";
import { ToOffer } from "../company/people/chosen-people";
import { CompanyContext, type CompanyContextValue } from "../company/use-company";
import { QueryProvider } from "../queries/query-provider";

vi.mock("../resumes/components/use-template-choice", () => ({ useTemplateChoice: () => ({ failed: false }) }));
vi.mock("../tailoring/use-tailoring-enabled", () => ({ useTailoringEnabled: () => false }));

const PAGE = 2;
let titles: string[];
const answer = (_limit?: number, cursor = "0", q = "") => {
  const found = titles.filter((title) => title.toLowerCase().includes(q.toLowerCase()));
  const end = Number(cursor) + PAGE;
  const items = found.slice(Number(cursor), end).map((title) => ({
    id: title,
    title,
    clientName: "",
    company: "",
    peopleCount: 1,
    status: "DRAFT",
    opens: false,
    expiresAt: "2027-01-30T00:00:00.000Z",
    usedAt: "2026-12-30T00:00:00.000Z",
    profiles: [],
    tailorings: [],
    letters: [],
    more: false,
  }));
  return Promise.resolve({ items, nextCursor: end < found.length ? String(end) : null, limit: 50 });
};
beforeEach(() => {
  titles = ["Alpha", "Beta", "Gamma", "Delta"];
  vi.spyOn(OffersService, "offersControllerFindPage").mockImplementation(answer as never);
  vi.spyOn(VacanciesService, "vacanciesControllerPage").mockImplementation(answer as never);
});
afterEach(cleanup);

const show = (page: ReactNode) =>
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <MemoryRouter>
            <CompanyContext.Provider value={{ manages: true, mayEdit: true } as CompanyContextValue}>{page}</CompanyContext.Provider>
          </MemoryRouter>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );

it.each([
  { name: "vacancies", page: <VacanciesPage />, nothing: en.vacancies.nothing, empty: en.vacancies.empty },
  { name: "offers", page: <OfferList />, nothing: en.company.offers.nothing, empty: en.company.offers.empty },
  {
    name: "offers to put people into",
    page: <ToOffer opened onClose={() => {}} profileDataIds={["a"]} />,
    nothing: en.company.offers.nothing,
    empty: en.company.search.offerEmpty,
  },
])("finds $name that are not loaded yet, and tells no match from an empty list", async ({ page, nothing, empty }) => {
  show(page);
  await screen.findByText("Alpha");
  expect(screen.queryByText("Delta")).toBeNull();
  const type = (value: string) => fireEvent.change(screen.getByRole("searchbox"), { target: { value } });
  type("delta");
  await screen.findByText("Delta");
  await waitFor(() => expect(screen.queryByText("Alpha")).toBeNull());
  type("nobody");
  await screen.findByText(nothing);
  expect(screen.queryByText(empty)).toBeNull();
  type("");
  await screen.findByText("Alpha");
});

it("has no search over a list seen at a glance", async () => {
  titles = ["Alpha"];
  show(<OfferList />);
  await screen.findByText("Alpha");
  expect(screen.queryByRole("searchbox")).toBeNull();
});
