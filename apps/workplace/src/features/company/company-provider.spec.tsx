// @vitest-environment happy-dom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { CompanyResumesService, CompanyService, EmployeesService } from "@repo/api-client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AuthContext, type AuthContextValue } from "../../components/auth-guard";
import { QueryProvider } from "../queries/query-provider";
import { CompanyProvider } from "./company-provider";
import { type Employee, type EmployeeList, useCompany } from "./use-company";

const status = vi.spyOn(CompanyService, "companiesControllerStatus");
const employees = vi.spyOn(EmployeesService, "employeesControllerFindPage");
const brand = vi.spyOn(CompanyResumesService, "anonymousResumesControllerNamedBrand");

const company = { id: "c", name: "Acme", role: "OWNER" as const };
const listOf = (...names: string[]): EmployeeList => ({
  items: names.map((fullName) => ({ id: fullName, fullName }) as Employee),
  nextCursor: null,
  total: 1,
  limit: 25,
});
const as = <T,>(answer: unknown) => answer as T;
const names = (list: EmployeeList | undefined) => list?.items.map(({ fullName }) => fullName);

const open = () =>
  renderHook(() => useCompany(), {
    wrapper: ({ children }) => (
      <AuthContext.Provider value={{ ofCompany: false } as AuthContextValue}>
        <QueryProvider>
          <CompanyProvider>{children}</CompanyProvider>
        </QueryProvider>
      </AuthContext.Provider>
    ),
  }).result;

beforeEach(() => {
  status.mockReset().mockReturnValue(as(Promise.resolve({ enabled: true, company })));
  employees.mockReset().mockReturnValue(as(Promise.resolve(listOf("Ada"))));
  brand.mockReset().mockReturnValue(as(Promise.resolve({ brand: { name: "Acme" } })));
});
afterEach(cleanup);

it("asks for no employees and no brand without a company", async () => {
  status.mockReturnValue(as(Promise.resolve({ enabled: true })));
  const now = open();
  await waitFor(() => expect(now.current.checking).toBe("done"));
  expect(now.current.manages).toBe(false);
  expect(employees).not.toHaveBeenCalled();
  expect(brand).not.toHaveBeenCalled();
});

it("loads the employees and the brand of a company just made", async () => {
  status.mockReturnValue(as(Promise.resolve({ enabled: true })));
  const now = open();
  await waitFor(() => expect(now.current.checking).toBe("done"));
  act(() => now.current.setCompany(company));
  await waitFor(() => expect(names(now.current.employees)).toEqual(["Ada"]));
  await waitFor(() => expect(now.current.namedBrand).toEqual({ name: "Acme" }));
});

it("keeps a change made while an older list is on its way", async () => {
  const now = open();
  await waitFor(() => expect(names(now.current.employees)).toEqual(["Ada"]));
  let answer!: (list: EmployeeList) => void;
  employees.mockReturnValueOnce(as(new Promise<EmployeeList>((resolve) => (answer = resolve))));
  act(() => void now.current.loadEmployees());
  await waitFor(() => expect(employees).toHaveBeenCalledTimes(2));
  act(() => now.current.changeEmployees((items) => [{ id: "Bob", fullName: "Bob" } as Employee, ...items]));
  await act(async () => answer(listOf("Ada")));
  await waitFor(() => expect(names(now.current.employees)).toEqual(["Ada", "Bob"]));
});

it("loads the list again when a change comes before the first one", async () => {
  let asked = 0;
  // The first request never ends
  employees.mockImplementation(() => as(asked++ === 0 ? new Promise(() => {}) : Promise.resolve(listOf("Ada", "Bob"))));
  const now = open();
  await waitFor(() => expect(employees).toHaveBeenCalled());
  act(() => now.current.changeEmployees((items) => items));
  await waitFor(() => expect(names(now.current.employees)).toEqual(["Ada", "Bob"]));
});

it("gives the brand to resumes printed at the same time, and says when there is none", async () => {
  const now = open();
  await waitFor(() => expect(now.current.namedBrand).toBeDefined());
  brand.mockReturnValue(as(Promise.resolve({ brand: { name: "New" } })));
  const both = await act(() => Promise.all([now.current.latestNamedBrand(), now.current.latestNamedBrand()]));
  expect(both).toEqual([{ name: "New" }, { name: "New" }]);
  brand.mockReturnValue(as(Promise.resolve({})));
  expect(await act(() => now.current.latestNamedBrand())).toBeUndefined();
});
