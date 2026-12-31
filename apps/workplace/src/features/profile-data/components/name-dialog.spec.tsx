// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { EmployeesService, ProfileDataService } from "@repo/api-client";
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

it("suggests a title that is free among the profiles of the chosen employee, until one is typed", async () => {
  const ada = { id: "ada", fullName: "Ada", email: null, hasAccount: false };
  vi.spyOn(EmployeesService, "employeesControllerFindOne").mockResolvedValue(ada as never);
  vi.spyOn(EmployeesService, "employeesControllerFindPage").mockResolvedValue({
    items: [ada],
    nextCursor: null,
    limit: 300,
    total: 1,
  } as never);
  vi.spyOn(ProfileDataService, "profileDataControllerFreeTitle").mockImplementation(
    (async (title: string, employeeId?: string) => ({ title: employeeId ? `${title} 3` : `${title} 2` })) as never,
  );
  let ask!: () => void;
  const Page = () => {
    const names = useNameDialog();
    ask = () => void names.ask({ heading: "New", confirm: "Create", title: "CV", newFor: null, employeeId: null });
    return names.dialog;
  };
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <CompanyContext.Provider value={{ manages: true } as CompanyContextValue}>
            <Page />
          </CompanyContext.Provider>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );
  const title = () => screen.getByLabelText<HTMLInputElement>(en.profiles.titleLabel);

  act(() => ask());
  await screen.findByRole("button", { name: "Create" });
  expect(title().value).toBe("CV 2");
  fireEvent.click(await screen.findByRole("combobox"));
  fireEvent.click(await screen.findByRole("option", { name: /Ada/ }));
  await waitFor(() => expect(title().value).toBe("CV 3"));
  fireEvent.change(title(), { target: { value: "Mine" } });
  fireEvent.click(screen.getByRole("combobox"));
  fireEvent.click(await screen.findByRole("option", { name: en.company.employees.nobody }));
  expect(title().value).toBe("Mine");
});

it("asks for the last of two names wanted at once, and renames without a number", async () => {
  const late: (() => void)[] = [];
  vi.spyOn(ProfileDataService, "profileDataControllerFreeTitle").mockImplementation(
    ((title: string) => new Promise((resolve) => late.push(() => resolve({ title: `${title} 2` })))) as never,
  );
  let ask!: ReturnType<typeof useNameDialog>["ask"];
  const Page = () => {
    const names = useNameDialog();
    ask = names.ask;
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
  const title = () => screen.getByLabelText<HTMLInputElement>(en.profiles.titleLabel).value;

  const first = ask({ heading: "Copy", confirm: "Create", title: "A", newFor: null });
  const second = ask({ heading: "Copy", confirm: "Create", title: "B", newFor: null });
  await waitFor(() => expect(late).toHaveLength(2));
  await act(async () => late.forEach((answer) => answer()));
  expect(await first).toBeNull();
  await screen.findByRole("button", { name: "Create" });
  expect(title()).toBe("B 2");
  fireEvent.click(screen.getByRole("button", { name: "Create" }));
  expect(await second).toMatchObject({ title: "B 2" });

  act(() => void ask({ heading: "Rename", confirm: "Rename", title: "B" }));
  await screen.findByRole("button", { name: "Rename" });
  expect(title()).toBe("B");
});

it("opens without waiting long for a free title", async () => {
  vi.spyOn(ProfileDataService, "profileDataControllerFreeTitle").mockReturnValue(new Promise(() => {}) as never);
  let ask!: () => void;
  const Page = () => {
    const names = useNameDialog();
    ask = () => void names.ask({ heading: "New", confirm: "Create", title: "CV", newFor: null });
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
  await screen.findByRole("button", { name: "Create" }, { timeout: 3_000 });
});
