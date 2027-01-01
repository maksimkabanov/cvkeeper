// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { I18nProvider } from "@repo/i18n";
import { ApiError, ProfileDataService, ProfileDraftsService, ResumeLinksService, RevisionsService } from "@repo/api-client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CompanyContext, type CompanyContextValue } from "../features/company/use-company";
import { QueryProvider } from "../features/queries/query-provider";
import en from "../locales/en.json";
import { OfferedReviewPage } from "./offered-review";
import { ProfileReviewPage } from "./profile-review";

// It renders the resume in a frame, which is not what is tested here
vi.mock("../features/company/review-panes", () => ({
  ReviewPanes: ({ content }: { content: { basics: { label: string } } }) => <p>{content.basics.label}</p>,
}));

// A limit is no part of these tests
vi.mock("../features/plans/offer-context", () => ({ usePlanOffer: () => ({ offerPlans: vi.fn() }) }));
vi.mock("../features/name-limit/name-limit-context", () => ({ useNameLimit: () => ({ tellNameLimit: vi.fn() }) }));

const revision = (label: string, updatedAt: string) =>
  ({ revision: { content: { basics: { label } }, updatedAt, baseUpdatedAt: "p1" } }) as never;

beforeEach(() => {
  vi.spyOn(ProfileDataService, "profileDataControllerFindOne").mockResolvedValue({
    id: "p",
    updatedAt: "p1",
    content: {},
  } as never);
});
afterEach(cleanup);

const OUTDATED = new ApiError(
  { method: "POST", url: "" },
  { url: "", ok: false, status: 409, statusText: "", body: {} },
  "refused",
);

const show = (path = "/profiles/p/review") =>
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <CompanyContext.Provider value={{ manages: true } as CompanyContextValue}>
            <ModalsProvider>
              <MemoryRouter initialEntries={[path]}>
                <Routes>
                  <Route path="/profiles/:id/review" element={<ProfileReviewPage />} />
                  <Route path="/profiles/offered/:id/review" element={<OfferedReviewPage />} />
                  <Route path="/profiles" element={<p>List</p>} />
                </Routes>
              </MemoryRouter>
            </ModalsProvider>
          </CompanyContext.Provider>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );

it("shows the latest version after a refused decision, and decides about that one", async () => {
  vi.spyOn(RevisionsService, "revisionsControllerFind")
    .mockResolvedValueOnce(revision("First", "r1"))
    .mockResolvedValue(revision("Second", "r2"));
  const decide = vi
    .spyOn(RevisionsService, "revisionsControllerDecide")
    .mockRejectedValueOnce(OUTDATED)
    .mockResolvedValue(undefined as never);
  show();
  await screen.findByText("First");
  fireEvent.click(screen.getByRole("button", { name: en.company.revision.keep }));
  await screen.findByText("Second");
  const keep = screen.getByRole<HTMLButtonElement>("button", { name: en.company.revision.keep });
  await waitFor(() => expect(keep.disabled).toBe(false));
  fireEvent.click(keep);
  await screen.findByText("List");
  expect(decide.mock.calls.map(([, { revisionUpdatedAt }]) => revisionUpdatedAt)).toEqual(["r1", "r2"]);
});

it("shows the latest version of an offered profile after a refused decision, and decides about that one", async () => {
  const offered = (label: string, updatedAt: string) =>
    ({ id: "d", title: "CV", project: "", updatedAt, basedOnId: null, employee: { fullName: "Ada" }, content: { basics: { label } } }) as never;
  vi.spyOn(ProfileDraftsService, "profileDraftsControllerFind")
    .mockResolvedValueOnce(offered("First", "d1"))
    .mockResolvedValue(offered("Second", "d2"));
  const decide = vi
    .spyOn(ProfileDraftsService, "profileDraftsControllerDecide")
    .mockRejectedValueOnce(OUTDATED)
    .mockResolvedValue({} as never);
  show("/profiles/offered/d/review");
  await screen.findByText("First");
  fireEvent.click(screen.getByRole("button", { name: en.company.offered.review.accept }));
  await screen.findByText("Second");
  const accept = screen.getByRole<HTMLButtonElement>("button", { name: en.company.offered.review.accept });
  await waitFor(() => expect(accept.disabled).toBe(false));
  fireEvent.click(accept);
  await screen.findByText("List");
  expect(decide.mock.calls.map(([, { updatedAt }]) => updatedAt)).toEqual(["d1", "d2"]);
});

it.each([
  ["a link that opens", async () => ({ profiles: [{ profileDataId: "p", opens: true, showsLook: false }] }), en.company.revision.acceptReaders],
  ["no answer about links", () => Promise.reject(new Error("offline")), en.share.unknown.text],
  ["no links", async () => ({ profiles: [] }), undefined],
])("before the changes are accepted, tells of readers with %s", async (_what, answer, question) => {
  vi.spyOn(ResumeLinksService, "resumeLinksControllerOfProfiles").mockImplementation(answer);
  vi.spyOn(RevisionsService, "revisionsControllerFind").mockReset().mockResolvedValue(revision("First", "r1"));
  const decide = vi.spyOn(RevisionsService, "revisionsControllerDecide").mockReset().mockResolvedValue(undefined as never);
  show();
  await screen.findByText("First");
  fireEvent.click(screen.getByRole("button", { name: en.company.revision.accept }));
  if (question) {
    await screen.findByText(question);
    expect(decide).not.toHaveBeenCalled();
  } else await waitFor(() => expect(decide).toHaveBeenCalledOnce());
});
