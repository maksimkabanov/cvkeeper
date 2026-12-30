// @vitest-environment happy-dom
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { EmployeesService } from "@repo/api-client";
import { createQueryClient } from "../queries/query-client";
import { employeeQuery } from "./employee-queries";
import { fetchAlike, useAlike } from "./use-alike";
import type { Employee } from "./use-company";

const employee = (id: string, fullName: string): Employee => ({
  id,
  fullName,
  email: null,
  createdAt: "",
  profiles: 0,
  hasAccount: false,
  manages: false,
});
const ada = employee("ada", "Ada Lee");
const bob = employee("bob", "Bob Ray");
const alike = vi.spyOn(EmployeesService, "employeesControllerAlike");
let client: QueryClient;

beforeEach(() => {
  client = createQueryClient();
  alike.mockReset();
});

const show = (people: { name?: string; email?: string }[], ids: string[] = []) =>
  renderHook((props: { people: typeof people; ids: string[] }) => useAlike(props.people, props.ids), {
    initialProps: { people, ids },
    wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });

it("tells who is not compared yet, so that nobody passes for a new one", async () => {
  alike.mockResolvedValueOnce({ items: [ada], total: 4, limit: 5 } as never);
  const { result, rerender } = show([{ name: "Ada Lee" }]);
  expect(result.current.isCompared({ name: "Ada Lee" })).toBe(false);
  await waitFor(() => expect(result.current.employees).toEqual([ada]));
  expect([result.current.isCompared({ name: " Ada Lee " }), result.current.room]).toEqual([true, 1]);

  alike.mockResolvedValue({ items: [ada, bob], total: 4, limit: 5 } as never);
  rerender({ people: [{ name: "Ada Lee" }, { name: "Bob Ray" }], ids: [] });
  expect(result.current.employees).toEqual([ada]);
  expect(result.current.isCompared({ name: "Bob Ray" })).toBe(false);
  await waitFor(() => expect(result.current.isCompared({ name: "Bob Ray" })).toBe(true));
  expect(result.current.employees).toEqual([ada, bob]);
});

it("counts on somebody added a moment ago until the server says they are gone", async () => {
  alike.mockResolvedValue({ items: [], total: 0, limit: 5 } as never);
  const people = [{ name: "Ada Lee" }];
  const { result, rerender } = show(people);
  await waitFor(() => expect(result.current.employees).toEqual([]));
  client.setQueryData(employeeQuery("bob").queryKey, bob);
  rerender({ people, ids: ["bob"] });
  expect(result.current.employees).toEqual([bob]);
  await waitFor(() => expect(result.current.employees).toEqual([]));
});

it("keeps the last answer when the next one does not come", async () => {
  alike.mockResolvedValueOnce({ items: [ada], total: 1, limit: 5 } as never);
  const { result, rerender } = show([{ name: "Ada Lee" }]);
  await waitFor(() => expect(result.current.employees).toEqual([ada]));
  alike.mockRejectedValue(new Error("away"));
  rerender({ people: [{ name: "Ada Lee" }, { name: "Bob Ray" }], ids: [] });
  await waitFor(() => expect(result.current.failed).toBe(true), { timeout: 5000 });
  expect(result.current.employees).toEqual([ada]);
  expect(result.current.isCompared({ name: "Bob Ray" })).toBe(false);
});

it("asks anew when it opens again: somebody may have been added since", async () => {
  alike.mockResolvedValueOnce({ items: [], total: 0, limit: 5 } as never);
  const first = show([{ name: "Ada Lee" }]);
  await waitFor(() => expect(first.result.current.employees).toEqual([]));
  first.unmount();
  await new Promise((resolve) => setTimeout(resolve, 5));
  alike.mockResolvedValueOnce({ items: [ada], total: 1, limit: 5 } as never);
  const { result } = show([{ name: "Ada Lee" }]);
  expect(result.current.employees).toBeUndefined();
  await waitFor(() => expect(result.current.employees).toEqual([ada]));
});

it("compares more people than one request takes", async () => {
  alike.mockResolvedValueOnce({ items: [ada], total: 2, limit: 5 } as never);
  alike.mockResolvedValueOnce({ items: [ada, bob], total: 2, limit: 5 } as never);
  const people = Array.from({ length: 1001 }, (_, index) => ({ name: `Person ${index}` }));
  const { items, people: compared } = await fetchAlike({ people, ids: [] });
  expect(alike.mock.calls.map(([sent]) => sent.people.length)).toEqual([1000, 1]);
  expect([items, compared.size]).toEqual([[ada, bob], 1001]);
});
