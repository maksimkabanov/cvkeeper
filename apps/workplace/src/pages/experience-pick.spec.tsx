// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { ApiError, ExperienceService, LettersService, PicksService, ProfileDataService, SkillsService, VacanciesService } from "@repo/api-client";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AuthContext, type AuthContextValue } from "../components/auth-guard";
import { CompanyContext, type CompanyContextValue } from "../features/company/use-company";
import { LimitContext } from "../features/name-limit/name-limit-context";
import { OfferContext } from "../features/plans/offer-context";
import { QueryProvider } from "../features/queries/query-provider";
import en from "../locales/en.json";
import { ExperiencePickPage } from "./experience-pick";

const VERSION = "2027-01-01T00:00:00.000Z";
const status = vi.spyOn(PicksService, "picksControllerStatus");
const add = vi.spyOn(PicksService, "picksControllerAdd");
const result = vi.spyOn(PicksService, "picksControllerResult");
const history = vi.spyOn(ExperienceService, "experienceControllerFind");
const profiles = vi.spyOn(ProfileDataService, "profileDataControllerFindPage");
const profile = vi.spyOn(ProfileDataService, "profileDataControllerFindOne");
const create = vi.spyOn(ProfileDataService, "profileDataControllerCreate");
const addProfile = vi.spyOn(VacanciesService, "vacanciesControllerAddProfile");
vi.spyOn(ProfileDataService, "profileDataControllerFreeTitle").mockImplementation((async (title: string) => ({ title })) as never);
vi.spyOn(LettersService, "lettersControllerLastVacancy").mockResolvedValue({} as never);
vi.spyOn(SkillsService, "skillsControllerFind").mockResolvedValue({
  skills: [{ id: "s", name: "Go", level: null, spellings: ["go"] }],
  groups: [{ id: "g", name: "Languages", skillIds: ["s"] }],
} as never);

const allowance = (job?: object) => ({ enabled: true, limit: 3, days: 30, remaining: 2, ...(job && { job }) }) as never;
const DONE = allowance({ id: "j", status: "DONE" });
const HISTORY = {
  work: [
    { id: "a", name: "Acme", startDate: "2023-01", highlights: ["Moved to Go", "Made coffee"] },
    { id: "b", name: "Globex", startDate: "2020-01", endDate: "2022-12" },
    { id: "c", name: "Initech", startDate: "2018-01", endDate: "2019-12" },
  ],
};

const Landed = () => {
  const { pathname, state } = useLocation();
  return <p>{`landed ${pathname} ${JSON.stringify(state)}`}</p>;
};
const open = (state?: object) =>
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <AuthContext.Provider value={{ person: { name: "Ada", email: "ada@example.com" } } as AuthContextValue}>
            <CompanyContext.Provider value={{ mayEdit: true, manages: false } as CompanyContextValue}>
              <OfferContext.Provider value={{ offerPlans: vi.fn() }}>
                <LimitContext.Provider value={{ tellNameLimit: () => "" }}>
                  <RouterProvider
                    router={createMemoryRouter(
                      [
                        { path: "/experience/pick", element: <ExperiencePickPage /> },
                        { path: "*", element: <Landed /> },
                      ],
                      { initialEntries: [{ pathname: "/experience/pick", state }] },
                    )}
                  />
                </LimitContext.Provider>
              </OfferContext.Provider>
            </CompanyContext.Provider>
          </AuthContext.Provider>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );
const press = async (name: string) => fireEvent.click(await screen.findByRole("button", { name }));

beforeEach(() => {
  status.mockReset().mockResolvedValue(DONE);
  add.mockReset();
  history.mockReset().mockResolvedValue({ content: HISTORY, updatedAt: VERSION } as never);
  profiles.mockReset().mockResolvedValue({ items: [{ id: "p", title: "Main", project: "" }], nextCursor: null } as never);
  profile.mockReset().mockResolvedValue({
    content: { basics: { name: "Ada", label: "Engineer" }, work: [{ name: "Old" }] },
    look: { template: "classic" },
  } as never);
  create.mockReset().mockResolvedValue({ id: "new" } as never);
  addProfile.mockReset().mockResolvedValue(undefined as never);
  result.mockReset().mockResolvedValue({
    experienceUpdatedAt: VERSION,
    vacancyId: "v",
    vacancy: { title: "Go developer", company: "Soft", language: "en", requirements: [{ id: "r1", text: "Go", kind: "MUST" }, { id: "r2", text: "Rust", kind: "NICE" }] },
    picks: [
      { path: "/work/0", text: "Acme", requirementIds: [], reason: "Your present job" },
      { path: "/work/0/highlights/0", text: "Moved to Go", requirementIds: ["r1"], reason: "" },
      { path: "/work/2", text: "Initech", requirementIds: [], reason: "" },
    ],
  } as never);
});
afterEach(cleanup);

it("makes a resume of what is ticked and goes on to its edits for the same vacancy", async () => {
  open();
  await screen.findByText("Your present job");
  // The job between the two that were picked
  screen.getByText(en.pick.gap.replace("{from}", "2020-01").replace("{to}", "2022-12"));
  screen.getByText("Rust");
  fireEvent.click(screen.getByRole("checkbox", { name: /Globex/ }));
  expect(screen.queryByText(en.pick.gap.replace("{from}", "2020-01").replace("{to}", "2022-12"))).toBeNull();

  await waitFor(() => expect(screen.getByRole("button", { name: en.pick.create }).hasAttribute("disabled")).toBe(false));
  await press(en.pick.create);
  await press(en.profiles.create);
  await screen.findByText('landed /profiles/new/tailor {"vacancyId":"v"}');
  const sent = create.mock.calls[0][0];
  expect(sent).toMatchObject({ title: "Main", project: "Go developer, Soft", look: { template: "classic" } });
  expect(sent.content).toMatchObject({ basics: { name: "Ada", label: "Engineer" } });
  const { work } = sent.content as { work: { name: string; highlights?: string[] }[] };
  expect(work.map(({ name, highlights }) => [name, highlights])).toEqual([["Acme", ["Moved to Go"]], ["Globex", undefined], ["Initech", undefined]]);
  expect(addProfile).toHaveBeenCalledWith("v", "new");
});

it("starts the first resume of a person with their account and skills", async () => {
  profiles.mockResolvedValue({ items: [], nextCursor: null } as never);
  open();
  await screen.findByText(en.pick.noBase);
  await press(en.pick.create);
  await press(en.profiles.create);
  await screen.findByText(/landed/);
  expect(create.mock.calls[0][0].content).toMatchObject({
    basics: { name: "Ada", email: "ada@example.com" },
    skills: [{ name: "Languages", keywords: ["Go"] }],
  });
});

it("sends the vacancy with the version of the history, and says why it was refused", async () => {
  status.mockResolvedValue(allowance());
  const body = { code: "PICK_RUNNING" };
  add.mockRejectedValue(new ApiError({ method: "POST", url: "" }, { url: "", ok: false, status: 409, statusText: "", body }, ""));
  open();
  fireEvent.change(await screen.findByRole("textbox", { name: /Vacancy text/ }), { target: { value: " Go developer " } });
  await press(en.pick.start);
  await screen.findByText(en.pick.problems.running);
  expect(add).toHaveBeenCalledWith({ vacancy: "Go developer", wishes: "", language: "en", updatedAt: VERSION });
});

it("leads to filling an empty history in, without asking for a vacancy", async () => {
  status.mockResolvedValue(allowance());
  history.mockResolvedValue({ content: {} } as never);
  open();
  const link = await screen.findByRole("link", { name: en.pick.fill });
  expect(link.getAttribute("href")).toBe("/experience");
  expect(screen.queryByRole("button", { name: en.pick.start })).toBeNull();
});

it("opens with the vacancy it was asked for, over the picks for another one", async () => {
  vi.spyOn(VacanciesService, "vacanciesControllerOne").mockResolvedValue({ text: "Rust developer" } as never);
  open({ vacancyId: "other" });
  await waitFor(() => expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: /Vacancy text/ }).value).toBe("Rust developer"));
  await press(en.pick.back);
  await screen.findByText("Your present job");
});
