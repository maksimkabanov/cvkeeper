// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { I18nProvider } from "@repo/i18n";
import { ApiError, ProfileDataService, RevisionsService } from "@repo/api-client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { CompanyContext, type CompanyContextValue } from "../features/company/use-company";
import { QueryProvider } from "../features/queries/query-provider";
import { LinksContext, type ResumeLinksContext } from "../features/resume-links/links-context";
import en from "../locales/en.json";
import { ProfileReviewPage } from "./profile-review";

// It renders the resume in a frame, which is not what is tested here
vi.mock("../features/company/review-panes", () => ({
  ReviewPanes: ({ content }: { content: { basics: { label: string } } }) => <p>{content.basics.label}</p>,
}));

const revision = (label: string, updatedAt: string) =>
  ({ revision: { content: { basics: { label } }, updatedAt, baseUpdatedAt: "p1" } }) as never;

afterEach(cleanup);

it("shows the latest version after a refused decision, and decides about that one", async () => {
  vi.spyOn(ProfileDataService, "profileDataControllerFindOne").mockResolvedValue({
    id: "p",
    updatedAt: "p1",
    content: {},
  } as never);
  vi.spyOn(RevisionsService, "revisionsControllerStartReview").mockResolvedValue(undefined as never);
  vi.spyOn(RevisionsService, "revisionsControllerStopReview").mockResolvedValue(undefined as never);
  vi.spyOn(RevisionsService, "revisionsControllerFind")
    .mockResolvedValueOnce(revision("First", "r1"))
    .mockResolvedValue(revision("Second", "r2"));
  const decide = vi
    .spyOn(RevisionsService, "revisionsControllerDecide")
    .mockRejectedValueOnce(
      new ApiError({ method: "POST", url: "" }, { url: "", ok: false, status: 409, statusText: "", body: {} }, "refused"),
    )
    .mockResolvedValue(undefined as never);
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <CompanyContext.Provider value={{ manages: true } as CompanyContextValue}>
            <LinksContext.Provider value={{ latestLinks: async () => ({ items: [], blocked: false }) } as unknown as ResumeLinksContext}>
              <MemoryRouter initialEntries={["/profiles/p/review"]}>
                <Routes>
                  <Route path="/profiles/:id/review" element={<ProfileReviewPage />} />
                  <Route path="/profiles" element={<p>List</p>} />
                </Routes>
              </MemoryRouter>
            </LinksContext.Provider>
          </CompanyContext.Provider>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );
  await screen.findByText("First");
  fireEvent.click(screen.getByRole("button", { name: en.company.revision.keep }));
  await screen.findByText("Second");
  const keep = screen.getByRole<HTMLButtonElement>("button", { name: en.company.revision.keep });
  await waitFor(() => expect(keep.disabled).toBe(false));
  fireEvent.click(keep);
  await screen.findByText("List");
  expect(decide.mock.calls.map(([, { revisionUpdatedAt }]) => revisionUpdatedAt)).toEqual(["r1", "r2"]);
});
