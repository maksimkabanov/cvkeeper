// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import en from "../../../locales/en.json";
import { CompanyContext, type CompanyContextValue } from "../../company/use-company";
import { QueryProvider } from "../../queries/query-provider";
import { useNameDialog, type ProfileNames } from "./name-dialog";

afterEach(cleanup);

it("stays open with the reason of a refusal, and the next question starts without it", async () => {
  const submit = vi.fn<(names: ProfileNames) => Promise<string | undefined>>();
  const answered = vi.fn();
  let ask!: () => void;
  const Page = () => {
    const names = useNameDialog();
    ask = () => void names.ask({ heading: "New", confirm: "Create", title: "Engineer", submit }).then(answered);
    return names.dialog;
  };
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <CompanyContext.Provider value={{ manages: false } as CompanyContextValue}>
            <Page />
          </CompanyContext.Provider>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );

  act(() => ask());
  submit.mockResolvedValueOnce("Too many profiles");
  fireEvent.click(await screen.findByRole("button", { name: "Create" }));
  await screen.findByText("Too many profiles");
  expect(answered).not.toHaveBeenCalled();

  submit.mockResolvedValueOnce(undefined);
  fireEvent.click(screen.getByRole("button", { name: "Create" }));
  await waitFor(() => expect(answered).toHaveBeenCalledWith(expect.objectContaining({ title: "Engineer" })));
  act(() => ask());
  await screen.findByRole("button", { name: "Create" });
  expect(screen.queryByText("Too many profiles")).toBeNull();
});
