// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { I18nProvider } from "@repo/i18n";
import { LettersService, ProfileDataService } from "@repo/api-client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { QueryProvider } from "../features/queries/query-provider";
import en from "../locales/en.json";
import { ProfileLetterPage } from "./profile-letter";

const lettersOf = vi.spyOn(LettersService, "lettersControllerOf");
const letter = vi.spyOn(LettersService, "lettersControllerLetter");
const change = vi.spyOn(LettersService, "lettersControllerChange");
vi.spyOn(ProfileDataService, "profileDataControllerFindOne").mockResolvedValue({ title: "Analyst" } as never);

const list = (status: string) =>
  ({ enabled: true, limit: 5, remaining: 4, items: [{ id: "1", status, createdAt: "2026-01-01T00:00:00Z" }] }) as never;
const written = (text: string) => ({ id: "1", title: "Analyst", company: "Acme", text, toCheck: [] }) as never;

const open = () =>
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <RouterProvider
            router={createMemoryRouter([{ path: "/profiles/:id/letter", element: <ProfileLetterPage /> }], {
              initialEntries: ["/profiles/p/letter"],
            })}
          />
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );
const field = () => screen.findByLabelText<HTMLTextAreaElement>(en.letter.text, undefined, { timeout: 4000 });
const warnsOnLeaving = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));

beforeEach(() => {
  lettersOf.mockReset().mockResolvedValue(list("DONE"));
  letter.mockReset().mockResolvedValue(written("Dear Acme"));
  change.mockReset();
});
afterEach(cleanup);

it("asks until the letter is written and then opens it", async () => {
  lettersOf.mockResolvedValueOnce(list("RUNNING"));
  open();
  await screen.findByText(en.letter.writing);
  expect((await field()).value).toBe("Dear Acme");
});

it("goes on asking after an answer that did not come", async () => {
  lettersOf.mockResolvedValueOnce(list("RUNNING")).mockRejectedValueOnce(new Error("offline"));
  open();
  await screen.findByText(en.letter.writing);
  expect((await field()).value).toBe("Dear Acme");
});

it("keeps what is typed while the letter is being saved, as not saved", async () => {
  let save!: (saved: never) => void;
  change.mockReturnValue(new Promise((resolve) => (save = resolve)) as never);
  open();
  fireEvent.change(await field(), { target: { value: "Dear Acme, hello" } });
  expect(warnsOnLeaving()).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: en.letter.save }));
  fireEvent.change(await field(), { target: { value: "Dear Acme, hello again" } });
  save(written("Dear Acme, hello"));
  await waitFor(() => expect(screen.getByRole("button", { name: en.letter.save }).hasAttribute("data-loading")).toBe(false));
  expect((await field()).value).toBe("Dear Acme, hello again");
  expect(warnsOnLeaving()).toBe(true);

  change.mockResolvedValue(written("Dear Acme, hello again"));
  fireEvent.click(screen.getByRole("button", { name: en.letter.save }));
  await waitFor(() => expect(warnsOnLeaving()).toBe(false));
});
