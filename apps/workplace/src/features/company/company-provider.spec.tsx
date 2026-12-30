// @vitest-environment happy-dom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { CompanyResumesService, CompanyService } from "@repo/api-client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AuthContext, type AuthContextValue } from "../../components/auth-guard";
import { QueryProvider } from "../queries/query-provider";
import { CompanyProvider } from "./company-provider";
import { useCompany } from "./use-company";

const status = vi.spyOn(CompanyService, "companiesControllerStatus");
const brand = vi.spyOn(CompanyResumesService, "anonymousResumesControllerNamedBrand");

const company = { id: "c", name: "Acme", role: "OWNER" as const };
const as = <T,>(answer: unknown) => answer as T;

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
  brand.mockReset().mockReturnValue(as(Promise.resolve({ brand: { name: "Acme" } })));
});
afterEach(cleanup);

it("asks for no brand without a company", async () => {
  status.mockReturnValue(as(Promise.resolve({ enabled: true })));
  const now = open();
  await waitFor(() => expect(now.current.checking).toBe("done"));
  expect(now.current.manages).toBe(false);
  expect(brand).not.toHaveBeenCalled();
});

it("loads the brand of a company just made", async () => {
  status.mockReturnValue(as(Promise.resolve({ enabled: true })));
  const now = open();
  await waitFor(() => expect(now.current.checking).toBe("done"));
  act(() => now.current.setCompany(company));
  await waitFor(() => expect(now.current.namedBrand).toEqual({ name: "Acme" }));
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
