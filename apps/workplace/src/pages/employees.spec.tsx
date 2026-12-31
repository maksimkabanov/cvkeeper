// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { I18nProvider } from "@repo/i18n";
import { ApiError, AuthService, EmployeesService, ResumeUploadsService } from "@repo/api-client";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEmployee } from "../features/company/test-employee";
import { CompanyContext, type CompanyContextValue, type Employee } from "../features/company/use-company";
import { OfferContext } from "../features/plans/offer-context";
import { QueryProvider } from "../features/queries/query-provider";
import en from "../locales/en.json";
import { EmployeesPage } from "./employees";

const PAGE = 2;
let employees: Employee[];
const findPage = vi.spyOn(EmployeesService, "employeesControllerFindPage");
const findAll = vi.spyOn(EmployeesService, "employeesControllerFindAll");
const tailoring = vi.spyOn(EmployeesService, "employeesControllerTailoring");
const send = vi.spyOn(AuthService, "companyInvitationsControllerSend");
const cancel = vi.spyOn(AuthService, "companyInvitationsControllerCancel");
const findOne = vi.spyOn(EmployeesService, "employeesControllerFindOne");
const uploads = vi.spyOn(ResumeUploadsService, "uploadsControllerList");
const foundBy = (q: string, status?: string) =>
  employees.filter((one) => one.fullName.toLowerCase().includes(q.toLowerCase()) && (!status || one.status === status));

beforeEach(() => {
  employees = [];
  tailoring.mockReset().mockRejectedValue(new Error("off"));
  uploads.mockReset().mockRejectedValue(new Error("off"));
  send.mockReset().mockResolvedValue(undefined as never);
  findAll.mockReset().mockImplementation((async (q = "", status?: string) => ({ items: foundBy(q, status) })) as never);
  // The cursor is the number of those before the page
  findPage.mockReset().mockImplementation((async (limit = PAGE, cursor = "0", q = "", status?: string) => {
    const found = foundBy(q, status);
    const end = Number(cursor) + limit;
    const statuses = [...new Set(employees.map((one) => one.status))].map((status) => ({
      status,
      count: employees.filter((one) => one.status === status).length,
    }));
    const nextCursor = end < found.length ? String(end) : null;
    return { items: found.slice(Number(cursor), end), nextCursor, total: employees.length, limit: 25, statuses };
  }) as never);
});
afterEach(cleanup);

const show = (company: Partial<CompanyContextValue>) => {
  const value: CompanyContextValue = {
    status: undefined,
    checking: "done",
    setCompany: vi.fn(),
    reload: vi.fn(),
    manages: false,
    mayEdit: true,
    onlyReads: false,
    namedBrand: undefined,
    latestNamedBrand: vi.fn(),
    reloadNamedBrand: vi.fn(),
    ...company,
  };
  return render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <MemoryRouter>
            <CompanyContext.Provider value={value}>
              <OfferContext.Provider value={{ offerPlans: vi.fn() }}>
                <ModalsProvider>
                  <EmployeesPage />
                </ModalsProvider>
              </OfferContext.Provider>
            </CompanyContext.Provider>
          </MemoryRouter>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  ).container;
};
const owner: Partial<CompanyContextValue> = {
  manages: true,
  status: { enabled: true, company: { id: "c", name: "Acme", role: "OWNER" } },
};
const linksTo = (page: HTMLElement, path: string) => page.querySelector(`a[href="${path}"]`);

describe("EmployeesPage", () => {
  it.each(["loading", "failed", "done"] as const)(
    "says nothing of employees to who manages no company, with the check %s",
    (checking) => {
      expect(show({ checking }).innerHTML).not.toMatch(/employee|company/i);
      expect(findPage).not.toHaveBeenCalled();
    },
  );

  it("shows a manager the employees, how many of the limit they are and every way to add", async () => {
    employees = [testEmployee("Ada Lovelace", { email: "ada@example.com", profiles: 3, status: "noAccount" })];
    const page = show({ manages: true });
    await screen.findByText("Ada Lovelace");
    for (const text of ["Added: 1 of 25", "Profiles: 3 · ada@example.com", en.company.employees.add]) {
      expect(page.textContent).toContain(text);
    }
    expect(linksTo(page, "/employees/search")).toBeTruthy();
    expect(screen.getByRole("button", { name: en.company.employees.addMore })).toBeTruthy();
  });

  it("offers to add the first one", async () => {
    const page = show({ manages: true });
    await screen.findByText(en.company.employees.empty);
    for (const path of ["/employees/upload", "/employees/import"]) expect(linksTo(page, path)).toBeTruthy();
  });

  it("finds somebody whose page is not loaded", async () => {
    employees = ["Ada", "Bob", "Zoe"].map((name) => testEmployee(name));
    show(owner);
    await screen.findByText("Ada");
    expect(screen.queryByText("Zoe")).toBeNull();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zo" } });
    expect(await screen.findByText("Zoe")).toBeTruthy();
    expect(screen.queryByText("Ada")).toBeNull();
  });

  it("lets every manager compare several, but only the owner touch their accounts", async () => {
    employees = [testEmployee("Ada", { email: "ada@a.co" }), testEmployee("Bob")];
    show({ manages: true });
    await screen.findByText("Ada");
    fireEvent.click(screen.getByRole("button", { name: en.lists.select }));
    const compare = screen.getByRole<HTMLButtonElement>("button", { name: en.company.compare.open });
    expect(compare.disabled).toBe(true);
    fireEvent.click(screen.getAllByRole("checkbox")[1]!);
    expect(compare.disabled).toBe(false);
    expect(screen.queryByRole("button", { name: new RegExp(en.company.selected.stop) })).toBeNull();
  });

  it("invites all who were not, also those whose page is not loaded", async () => {
    const withEmail = (name: string, status: Employee["status"] = "none") => testEmployee(name, { email: `${name}@a.co`, status });
    employees = [withEmail("Ada"), withEmail("Bob", "active"), withEmail("Cat"), withEmail("Dan"), withEmail("Eve")];
    show(owner);
    fireEvent.click(await screen.findByRole("button", { name: /4/ }));
    await waitFor(() => expect(screen.getAllByRole<HTMLInputElement>("checkbox").every(({ checked }) => checked)).toBe(true));
    // They are selected without being loaded
    expect(screen.queryByText("Eve")).toBeNull();
    expect(screen.queryByText("Bob")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.company.selected.invite) }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click([...dialog.querySelectorAll("button")].at(-1)!);
    await waitFor(() => expect(send).toHaveBeenCalledTimes(4));
  });

  it("lets nobody be unticked while the others are still being selected", async () => {
    employees = ["Ada", "Bob", "Cat"].map((name) => testEmployee(name));
    show(owner);
    await screen.findByText("Ada");
    let late!: () => void;
    const answer = findAll.getMockImplementation()!;
    findAll.mockImplementationOnce(((...query: Parameters<typeof answer>) =>
      new Promise((resolve) => (late = () => resolve(answer(...query) as never)))) as never);
    fireEvent.click(screen.getByRole("button", { name: /3/ }));
    const boxes = () => screen.getAllByRole<HTMLInputElement>("checkbox");
    await waitFor(() => expect(late).toBeDefined());
    expect(boxes().every(({ disabled }) => disabled)).toBe(true);
    late();
    await waitFor(() => expect(boxes().map(({ checked, disabled }) => checked && !disabled)).toEqual([true, true, true]));
    fireEvent.click(boxes()[0]!);
    expect(screen.getByRole("button", { name: new RegExp(`^${en.company.selected.invite}`) }).hasAttribute("disabled")).toBe(true);
    expect(boxes().some(({ checked }) => checked)).toBe(false);
  });

  it("leaves selected those an action failed for, as they are now and without the gone", async () => {
    employees = ["Ada", "Bob"].map((name) => testEmployee(name, { status: "invited", accountEmail: `${name}@a.co` }));
    show(owner);
    await screen.findByText("Bob");
    fireEvent.click(screen.getByRole("button", { name: en.lists.select }));
    fireEvent.click(screen.getAllByRole("checkbox")[0]!);
    const action = (text: string) => screen.findByRole<HTMLButtonElement>("button", { name: new RegExp(`^${text}`) });
    findOne.mockImplementation((async (id: string) => {
      const one = employees.find((employee) => employee.id === id);
      if (one) return one;
      throw new ApiError({ method: "GET", url: "" }, { url: "", ok: false, status: 404, statusText: "", body: {} }, "");
    }) as never);
    cancel.mockImplementation((async () => {
      employees = [testEmployee("Ada", { status: "active", accountEmail: "Ada@a.co" })];
      throw new Error("away");
    }) as never);
    await waitFor(async () => expect((await action(en.company.selected.cancel)).disabled).toBe(false));
    fireEvent.click(await action(en.company.selected.cancel));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click([...dialog.querySelectorAll("button")].at(-1)!);
    // Without "1 of 2": it fits everybody who is left
    await waitFor(async () => expect((await action(en.company.selected.stop)).textContent).toBe(en.company.selected.stop));
    expect((await action(en.company.selected.stop)).disabled).toBe(false);
    expect((await action(en.company.selected.cancel)).disabled).toBe(true);
  });
});
