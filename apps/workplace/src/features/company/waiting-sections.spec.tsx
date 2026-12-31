// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { ProfileDataService, ProfileDraftsService } from "@repo/api-client";
import { I18nProvider } from "@repo/i18n";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "../../locales/en.json";
import { QueryProvider } from "../queries/query-provider";
import { OfferedSection } from "./offered-section";
import { RevisedSection } from "./revised-section";
import { CompanyContext, type CompanyContextValue } from "./use-company";

const manager = {
  status: { enabled: true, company: { role: "OWNER" } },
  manages: true,
  onlyReads: false,
} as unknown as CompanyContextValue;

let count: number;
/** How many an employee may have. */
const limit = 6;
const answer = (size = 50, cursor = "0") => {
  const start = Number(cursor);
  const next = Math.min(start + size, count);
  const items = Array.from({ length: next - start }, (_, index) => ({
    id: String(start + index),
    title: `CV ${start + index}`,
    project: "",
    status: "PENDING",
    employee: { id: "ada", fullName: "Ada" },
  }));
  return Promise.resolve({ items, nextCursor: next < count ? String(next) : null, total: count, limit });
};
const profiles = vi.spyOn(ProfileDataService, "profileDataControllerFindPage");
const drafts = vi.spyOn(ProfileDraftsService, "profileDraftsControllerList");
beforeEach(() => {
  profiles.mockReset().mockImplementation(answer as never);
  drafts.mockReset().mockImplementation(answer as never);
});
afterEach(cleanup);

const employee = { ...manager, status: { enabled: true, company: { role: null } }, manages: false, onlyReads: true } as unknown as CompanyContextValue;

const show = (section: ReactNode, company = manager) =>
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <MemoryRouter>
            <CompanyContext.Provider value={company}>{section}</CompanyContext.Provider>
          </MemoryRouter>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );
const links = () => screen.queryAllByRole("link");

it.each([
  { name: "changes", section: <RevisedSection />, last: "/profiles/5/review" },
  { name: "new profiles", section: <OfferedSection profiles={[]} />, last: "/profiles/offered/5/review" },
])("shows a manager a few of the $name to decide on, and the rest when asked", async ({ section, last }) => {
  count = 6;
  show(section);
  await waitFor(() => expect(links()).toHaveLength(4));
  fireEvent.click(screen.getByRole("button", { name: en.lists.loadMore }));
  await waitFor(() => expect(links()).toHaveLength(6));
  expect(links().at(-1)?.getAttribute("href")).toBe(last);
  expect(screen.queryByRole("button", { name: en.lists.loadMore })).toBeNull();
});

it.each([5, 6])("offers an employee another new profile only below the limit, whatever is loaded: %s", async (has) => {
  count = has;
  show(<OfferedSection profiles={[]} />, employee);
  await waitFor(() => expect(links()).toHaveLength(4));
  expect(screen.queryByRole("button", { name: en.company.offered.start }) !== null).toBe(has < limit);
});

it("says that the proposed changes did not load", async () => {
  profiles.mockRejectedValue(new Error("away"));
  show(<RevisedSection />);
  await screen.findByText(en.company.revision.loadFailed, undefined, { timeout: 5_000 });
});
