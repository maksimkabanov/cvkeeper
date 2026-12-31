// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { I18nProvider } from "@repo/i18n";
import { ApiError, ResumeLinksService } from "@repo/api-client";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CompanyContext, type CompanyContextValue } from "../features/company/use-company";
import { useInfiniteList } from "../features/lists/infinite-list";
import type { ProfileDataSummary } from "../features/profile-data/model/types";
import { QueryProvider } from "../features/queries/query-provider";
import type { ResumeLink } from "../features/resume-links/api";
import { ResumeLinksProvider } from "../features/resume-links/components/resume-links-provider";
import { ShareButton } from "../features/resume-links/components/share-button";
import { SharedMark } from "../features/resume-links/components/shared-mark";
import en from "../locales/en.json";
import { LinksPage } from "./links";

vi.mock("../features/resumes/components/use-template-choice", () => ({
  useTemplateChoice: () => ({ chosen: { templates: [], request: { templateId: "classic", settings: {} } }, failed: false }),
}));
vi.mock("../features/resume-links/components/use-saved-profile", () => ({ useSavedProfile: () => ({}) }));
vi.mock("../features/resumes/model/photo-problem", () => ({ photoProblem: () => undefined }));

const PAGE = 2;
let stored: ResumeLink[];
/** They keep their place, as the api goes on after a position, not after a number of links. */
let deleted: Set<string>;
let blocked: boolean;
const find = vi.spyOn(ResumeLinksService, "resumeLinksControllerFindPage");
const create = vi.spyOn(ResumeLinksService, "resumeLinksControllerCreate");
const update = vi.spyOn(ResumeLinksService, "resumeLinksControllerUpdate");
const remove = vi.spyOn(ResumeLinksService, "resumeLinksControllerRemove");

const linkTo = (profile: string, number = 1) =>
  ({
    id: `${profile}-${number}`,
    code: `code-${profile}-${number}`,
    handleName: null,
    name: null,
    profileDataId: profile,
    profileDataTitle: `CV ${profile}`,
    employeeName: null,
    access: "ANYONE",
    hidden: [],
    anonymous: false,
    alias: "",
    mine: true,
    opens: true,
    followsProfile: true,
    templateId: "classic",
    settings: {},
    updatedAt: "2026-12-30T00:00:00.000Z",
  }) as unknown as ResumeLink;

beforeEach(() => {
  blocked = false;
  deleted = new Set();
  // The cursor is the place where the next page starts
  find.mockReset().mockImplementation((async (_limit?: number, cursor = "0", q = "", profileId?: string) => {
    const found = stored.slice(Number(cursor)).filter(
      (link) => !deleted.has(link.id) && link.profileDataTitle.toLowerCase().includes(q.toLowerCase()) && (!profileId || link.profileDataId === profileId),
    );
    const next = found[PAGE];
    return { items: found.slice(0, PAGE), nextCursor: next ? String(stored.indexOf(next)) : null, handleName: "jane-doe", blocked };
  }) as never);
  create.mockReset().mockImplementation((async ({ profileDataId }: { profileDataId: string }) => {
    const link = linkTo(profileDataId, 9);
    stored = [link, ...stored];
    return link;
  }) as never);
  remove.mockReset().mockImplementation((async (id: string) => {
    deleted.add(id);
  }) as never);
});
afterEach(cleanup);

/** A list of profiles as the cards show it. */
function Cards() {
  const { items } = useInfiniteList<ProfileDataSummary>(["profiles", { search: "" }], async () => ({
    items: ["a", "b"].map((id) => ({ id, isShared: id === "a" }) as ProfileDataSummary),
    nextCursor: null,
  }));
  return items?.map(({ id, isShared }) => (
    <div key={id} data-testid={id}>
      {isShared ? <SharedMark profileId={id} /> : <ShareButton profileId={id} />}
    </div>
  ));
}

const show = (page = <LinksPage />) =>
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <MemoryRouter>
            <CompanyContext.Provider value={{ manages: false } as CompanyContextValue}>
              <ModalsProvider>
                <ResumeLinksProvider>{page}</ResumeLinksProvider>
              </ModalsProvider>
            </CompanyContext.Provider>
          </MemoryRouter>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );
const shownTitles = () => screen.queryAllByRole("listitem").map((row) => row.textContent?.match(/CV [a-e]/)?.[0]);

it("shows the links page by page and lets the server search among all", async () => {
  stored = ["a", "b", "c", "d", "e"].map((profile) => linkTo(profile));
  show();
  await waitFor(() => expect(shownTitles()).toEqual(["CV a", "CV b"]));
  fireEvent.click(screen.getByRole("button", { name: en.lists.loadMore }));
  await waitFor(() => expect(shownTitles()).toEqual(["CV a", "CV b", "CV c", "CV d"]));

  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "cv e" } });
  await waitFor(() => expect(shownTitles()).toEqual(["CV e"]));
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "nobody" } });
  await screen.findByText(en.links.nothing);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
  await waitFor(() => expect(shownTitles()).toEqual(["CV a", "CV b"]));
});

it("goes on with the next page when all shown links are deleted", async () => {
  stored = ["a", "b", "c"].map((profile) => linkTo(profile));
  show();
  for (const profile of ["a", "b"]) {
    fireEvent.click(await screen.findByRole("button", { name: `${en.share.delete}: CV ${profile}` }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: en.share.delete }));
    await waitFor(() => expect(shownTitles()).not.toContain(`CV ${profile}`));
  }
  await waitFor(() => expect(shownTitles()).toEqual(["CV c"]));
});

it("says that there are no links, and that sharing is blocked", async () => {
  stored = [];
  blocked = true;
  show();
  await screen.findByText(en.links.empty);
  expect(screen.getByText(en.share.blocked.text)).toBeTruthy();
});

it("asks only for the links of the profile, and marks its card when one is made", async () => {
  stored = [linkTo("a")];
  show(<Cards />);
  const card = await screen.findByTestId("b");
  fireEvent.click(within(card).getByRole("button", { name: en.share.action }));
  fireEvent.click(await screen.findByRole("button", { name: en.share.create }));
  await waitFor(() => expect(within(card).queryByRole("button", { name: en.share.mark })).toBeTruthy());
  expect(await screen.findByDisplayValue(/code-b-9/)).toBeTruthy();
  expect(new Set(find.mock.calls.map(([, , , profileId]) => profileId))).toEqual(new Set(["b"]));
});

it("names a link in any alphabet and shows its address before and after", async () => {
  stored = [linkTo("a")];
  update.mockReset().mockImplementation((async (_id: string, { name }: { name: string }) => ({
    ...linkTo("a"),
    handleName: "jane-doe",
    name,
  })) as never);
  show(<Cards />);
  fireEvent.click(within(await screen.findByTestId("a")).getByRole("button", { name: en.share.mark }));
  const field = await screen.findByRole("textbox", { name: en.share.name.label });
  expect(screen.queryByRole("button", { name: en.share.name.save })).toBeNull();

  fireEvent.change(field, { target: { value: "李" } });
  expect(screen.getByText(en.share.name.unusable)).toBeTruthy();
  expect(screen.queryByRole("button", { name: en.share.name.save })).toBeNull();

  fireEvent.change(field, { target: { value: "Бэкенд для банка" } });
  expect(screen.getByRole("status").textContent).toContain("/r/jane-doe/bekend-dlya-banka");
  fireEvent.click(screen.getByRole("button", { name: en.share.name.save }));
  expect(await screen.findByDisplayValue(/\/r\/jane-doe\/bekend-dlya-banka$/)).toBeTruthy();
  expect(update).toHaveBeenCalledWith("a-1", { name: "bekend-dlya-banka" });
});

it("says that another link has the name, until another one is typed", async () => {
  stored = [linkTo("a")];
  update.mockReset().mockRejectedValue(
    new ApiError(
      { method: "PATCH", url: "" },
      { url: "", ok: false, status: 409, statusText: "", body: { code: "LINK_NAME_TAKEN" } },
      "",
    ),
  );
  show(<Cards />);
  fireEvent.click(within(await screen.findByTestId("a")).getByRole("button", { name: en.share.mark }));
  const field = await screen.findByRole("textbox", { name: en.share.name.label });
  fireEvent.change(field, { target: { value: "cv" } });
  fireEvent.click(screen.getByRole("button", { name: en.share.name.save }));
  await screen.findByText(en.share.name.taken);
  fireEvent.change(field, { target: { value: "cv 2" } });
  expect(screen.queryByText(en.share.name.taken)).toBeNull();
});

it("takes the mark off the card when the last link is deleted", async () => {
  stored = [linkTo("a")];
  show(<Cards />);
  const card = await screen.findByTestId("a");
  fireEvent.click(within(card).getByRole("button", { name: en.share.mark }));
  fireEvent.click(await screen.findByRole("button", { name: en.share.delete }));
  fireEvent.click(within(await screen.findByRole("alert")).getByRole("button", { name: en.share.delete }));
  await waitFor(() => expect(within(card).queryByRole("button", { name: en.share.mark })).toBeNull());
  expect(remove).toHaveBeenCalledWith("a-1");
});
