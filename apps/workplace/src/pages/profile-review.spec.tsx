// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { I18nProvider } from "@repo/i18n";
import { ApiError, ProfileDataService, ResumeLinksService, RevisionsService } from "@repo/api-client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CompanyContext, type CompanyContextValue } from "../features/company/use-company";
import { QueryProvider } from "../features/queries/query-provider";
import en from "../locales/en.json";
import { ProfileReviewPage } from "./profile-review";

// It renders the resume in a frame, which is not what is tested here
vi.mock("../features/company/review-panes", () => ({
  ReviewPanes: ({ content }: { content: { basics: { label: string } } }) => <p>{content.basics.label}</p>,
}));

const revision = (label: string, updatedAt: string) =>
  ({ revision: { content: { basics: { label } }, updatedAt, baseUpdatedAt: "p1" } }) as never;

beforeEach(() => {
  vi.spyOn(ProfileDataService, "profileDataControllerFindOne").mockResolvedValue({
    id: "p",
    updatedAt: "p1",
    content: {},
  } as never);
  vi.spyOn(RevisionsService, "revisionsControllerStartReview").mockResolvedValue(undefined as never);
  vi.spyOn(RevisionsService, "revisionsControllerStopReview").mockResolvedValue(undefined as never);
});
afterEach(cleanup);

const show = () =>
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <CompanyContext.Provider value={{ manages: true } as CompanyContextValue}>
            <ModalsProvider>
              <MemoryRouter initialEntries={["/profiles/p/review"]}>
                <Routes>
                  <Route path="/profiles/:id/review" element={<ProfileReviewPage />} />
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
    .mockRejectedValueOnce(
      new ApiError({ method: "POST", url: "" }, { url: "", ok: false, status: 409, statusText: "", body: {} }, "refused"),
    )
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
