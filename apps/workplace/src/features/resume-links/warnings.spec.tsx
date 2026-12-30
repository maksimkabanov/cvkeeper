// @vitest-environment happy-dom
import type { ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { I18nProvider } from "@repo/i18n";
import { ProfileDataService, ResumeLinksService } from "@repo/api-client";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "../../locales/en.json";
import { ProfileReplacePage } from "../../pages/profile-replace";
import { CompanyContext, type CompanyContextValue } from "../company/use-company";
import { LimitContext } from "../name-limit/name-limit-context";
import { OfferContext } from "../plans/offer-context";
import { setPreference } from "../preferences/preferences";
import { ChoiceWindow } from "../profile-data/components/choice-window";
import { choiceState } from "../profile-data/model/choice";
import { useProfileSaving } from "../profile-editor/use-profile-saving";
import type { ProfileForm } from "../profile-editor/use-profile-form";
import { useProfileActions } from "../profile-list/use-profile-actions";
import { QueryProvider } from "../queries/query-provider";
import { LinksContext, type ResumeLinksContext } from "./links-context";
import type { SharedProfile } from "./shared-profiles";

vi.mock("../../components/auth-guard", () => ({ useAuth: () => ({ features: [], accountId: "me" }) }));
vi.mock("../downloads/save-file-context", () => ({ useSaveFile: () => ({ saveFile: vi.fn() }) }));
const sessionLost = vi.hoisted(() => new Set<() => void>());
vi.mock("@repo/api-client/refresh-on-unauthorized", () => ({
  onSessionLost: (listener: () => void) => {
    sessionLost.add(listener);
    return () => sessionLost.delete(listener);
  },
}));
// Its preview is a frame with a printed resume, which is not what is tested here
vi.mock("./components/link-look-dialog", () => ({
  LinkLookDialog: ({ onApply }: { onApply: (look: object) => void }) => (
    <button onClick={() => onApply({ templateId: "modern", settings: {} })}>Apply</button>
  ),
}));

const asked = vi.spyOn(ResumeLinksService, "resumeLinksControllerOfProfiles");
const update = vi.spyOn(ProfileDataService, "profileDataControllerUpdate");
const looks = vi.spyOn(ProfileDataService, "profileDataControllerChangeLooks");
const preview = vi.spyOn(ProfileDataService, "profileDataControllerPreviewReplace");
const replace = vi.spyOn(ProfileDataService, "profileDataControllerReplace");

const NO_ANSWER = "no answer";
/** What the api says of the profile "p". */
const answers = {
  none: [],
  closed: [{ profileDataId: "p", opens: false, showsLook: false }],
  ownLook: [{ profileDataId: "p", opens: true, showsLook: false }],
  follows: [{ profileDataId: "p", opens: true, showsLook: true }],
  [NO_ANSWER]: undefined,
} satisfies Record<string, SharedProfile[] | undefined>;
type Answer = keyof typeof answers;

const answer = (kind: Answer) => {
  const profiles = answers[kind];
  if (profiles) asked.mockResolvedValue({ profiles });
  else asked.mockRejectedValue(new Error("offline"));
};

beforeEach(() => {
  setPreference("warnAboutReaders", true);
  asked.mockReset();
  update.mockReset().mockResolvedValue({ id: "p", updatedAt: "2", content: {} } as never);
  looks.mockReset().mockResolvedValue({ profiles: 1 } as never);
  replace.mockReset().mockResolvedValue({ profiles: 1, changes: 1 } as never);
});
afterEach(cleanup);

const around = (children: ReactNode, state?: unknown) => (
  <MantineProvider env="test">
    <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
      <QueryProvider>
        <MemoryRouter initialEntries={[{ pathname: "/", state }]}>
          <CompanyContext.Provider value={{ manages: false } as CompanyContextValue}>
            <LinksContext.Provider value={{ reload: vi.fn() } as unknown as ResumeLinksContext}>
              <OfferContext.Provider value={{ offerPlans: vi.fn() }}>
                <LimitContext.Provider value={{ tellNameLimit: () => "" }}>
                  <ModalsProvider>{children}</ModalsProvider>
                </LimitContext.Provider>
              </OfferContext.Provider>
            </LinksContext.Provider>
          </CompanyContext.Provider>
        </MemoryRouter>
      </QueryProvider>
    </I18nProvider>
  </MantineProvider>
);

describe("a save in the editor", () => {
  const save = async ({ newText, newLook }: { newText: boolean; newLook: boolean }) => {
    const base = { id: "p", title: "CV", project: "", updatedAt: "1", content: {}, look: null } as never;
    const form = {
      profile: base,
      title: "CV",
      project: "",
      employeeId: null,
      content: newText ? { basics: { name: "Ada" } } : {},
      ...Object.fromEntries(
        ["setProfile", "setOwnLook", "setSaved", "setDraftOf", "setTitle", "setProject", "setContent"].map((name) => [name, vi.fn()]),
      ),
    } as unknown as ProfileForm;
    const { result } = renderHook(
      () =>
        useProfileSaving({
          id: "p",
          form,
          offers: false,
          proposes: false,
          owns: true,
          manages: false,
          lookToSave: () => (newLook ? { templateId: "modern", settings: {} } : undefined) as never,
          onUnderReview: async () => {},
        }),
      { wrapper: ({ children }) => around(children) },
    );
    await act(() => result.current.saveOver(base));
    return result.current;
  };

  it.each<[string, Answer, { newText: boolean; newLook: boolean }]>([
    ["a new text of a profile with an open link", "ownLook", { newText: true, newLook: false }],
    ["a new look that a link shows", "follows", { newText: false, newLook: true }],
    ["a new text without an answer", NO_ANSWER, { newText: true, newLook: false }],
    ["a new look without an answer", NO_ANSWER, { newText: false, newLook: true }],
  ])("asks about %s", async (_what, kind, change) => {
    answer(kind);
    const { shared, linksUnknown } = await save(change);
    expect(shared).toBeDefined();
    expect(linksUnknown).toBe(kind === NO_ANSWER);
    expect(update).not.toHaveBeenCalled();
  });

  it.each<[string, Answer, { newText: boolean; newLook: boolean }]>([
    ["a profile without links", "none", { newText: true, newLook: true }],
    ["links that open for nobody", "closed", { newText: true, newLook: true }],
    ["a new look that no link shows", "ownLook", { newText: false, newLook: true }],
  ])("does not ask about %s", async (_what, kind, change) => {
    answer(kind);
    expect((await save(change)).shared).toBeUndefined();
    expect(update).toHaveBeenCalledOnce();
  });

  it("neither asks nor saves once the session has ended, as the sign-in is shown", async () => {
    asked.mockImplementation(async () => {
      sessionLost.forEach((listener) => listener());
      throw new Error("401");
    });
    const { shared, saving } = await save({ newText: true, newLook: true });
    expect({ shared, saving }).toEqual({ shared: undefined, saving: false });
    expect(update).not.toHaveBeenCalled();
  });

  it("asks nothing when the user does not want it", async () => {
    setPreference("warnAboutReaders", false);
    expect((await save({ newText: true, newLook: true })).shared).toBeUndefined();
    expect(asked).not.toHaveBeenCalled();
  });
});

it.each<[Answer, string | undefined]>([
  ["none", undefined],
  ["closed", en.share.deleteProfile],
  ["follows", en.share.deleteProfile],
  [NO_ANSWER, en.share.unknown.delete],
])("says what becomes of the links of a deleted profile: %s", async (kind, warning) => {
  answer(kind);
  const list = { update: vi.fn(), reload: vi.fn() };
  const { result } = renderHook(
    () =>
      useProfileActions({
        list: list as never,
        group: undefined,
        employeeId: undefined,
        askNames: vi.fn(),
        titlesOf: () => [],
        failToAdd: () => "",
        onFail: vi.fn(),
      }),
    { wrapper: ({ children }) => around(children) },
  );
  await act(() => result.current.onDelete({ id: "p", title: "CV" } as never));
  await screen.findByText(en.profiles.deleteTitle);
  for (const text of [en.share.deleteProfile, en.share.unknown.delete]) {
    expect(screen.queryByText(text) !== null).toBe(text === warning);
  }
});

/** The question about the readers, if any, and then the change after a yes. */
const confirmed = async (question: string | undefined, yes: string, sent: () => boolean) => {
  if (question) {
    await screen.findByText(question);
    expect(sent()).toBe(false);
    const dialog = screen.getByRole("dialog");
    fireEvent.click([...dialog.querySelectorAll("button")].find(({ textContent }) => textContent === yes)!);
  }
  await waitFor(() => expect(sent()).toBe(true));
};

it.each<[Answer, string | undefined]>([
  ["none", undefined],
  ["ownLook", undefined],
  ["follows", en.profiles.choice.lookReaders],
  [NO_ANSWER, en.share.unknown.text],
])("asks before many profiles get another look: %s", async (kind, question) => {
  answer(kind);
  render(
    around(
      <ChoiceWindow action="look" profileIds={["p", "q"]} employeeOf={() => undefined} onClose={vi.fn()} onSend={() => vi.fn()} />,
    ),
  );
  fireEvent.click(await screen.findByText("Apply"));
  await confirmed(question, en.share.useLook, () => looks.mock.calls.length > 0);
  expect(asked).toHaveBeenCalledWith({ profileIds: ["p", "q"] });
});

it.each<[Answer, string | undefined]>([
  ["none", undefined],
  ["closed", undefined],
  ["ownLook", en.share.replace.text.replace("{titles}", "Mine")],
  [NO_ANSWER, en.share.unknown.text],
])("asks before a text is replaced: %s", async (kind, question) => {
  answer(kind);
  const change = { path: "/basics/label", segments: [{ text: "Go", match: true }], invalid: false };
  preview.mockResolvedValue({
    profiles: [
      { id: "p", title: "Mine", updatedAt: "1", changes: [change] },
      { id: "q", title: "Other", updatedAt: "1", changes: [change] },
    ],
    truncated: false,
  } as never);
  render(around(<ProfileReplacePage />, choiceState(["p", "q"])));
  fireEvent.change(screen.getByLabelText(en.profileReplace.find), { target: { value: "Go" } });
  fireEvent.submit(document.querySelector("form")!);
  await screen.findByText("Mine");
  const button = [...document.querySelectorAll("button")].find(({ textContent }) => textContent?.startsWith(en.profileReplace.replace));
  fireEvent.click(button!);
  await confirmed(question, en.profileReplace.replace, () => replace.mock.calls.length > 0);
});
