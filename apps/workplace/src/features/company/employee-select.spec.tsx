// @vitest-environment happy-dom
import { useState } from "react";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { EmployeesService } from "@repo/api-client";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "../../locales/en.json";
import { QueryProvider } from "../queries/query-provider";
import { EmployeeSelect } from "./employee-select";

const person = (id: string, fullName: string) => ({ id, fullName, email: `${id}@acme.co` });
const zoe = person("zoe", "Zoe");

vi.mock("./use-company", () => ({ useCompany: () => ({ manages: true }) }));

const chosen = vi.fn();
function Field({ initial = null }: { initial?: string | null }) {
  const [value, setValue] = useState(initial);
  const onChange = (id: string | null) => {
    chosen(id);
    setValue(id);
  };
  return <EmployeeSelect label="Employee" value={value} onChange={onChange} />;
}
const show = (initial?: string) =>
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <Field initial={initial} />
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );
const field = () => screen.getByRole<HTMLInputElement>("combobox");
// Mantine takes a change without the focus for one of the browser's autofill
const type = (value: string) => {
  field().focus();
  fireEvent.change(field(), { target: { value } });
};
const options = () => screen.queryAllByRole("option").map(({ textContent }) => textContent);

const findOne = vi.spyOn(EmployeesService, "employeesControllerFindOne");
const find = vi.spyOn(EmployeesService, "employeesControllerFindPage");
beforeEach(() => {
  findOne.mockReset().mockResolvedValue(zoe as never);
  // Two employees on the first page; Zoe is not among them
  find.mockImplementation((async (_limit?: number, _cursor?: string, q?: string) => {
    const all = [person("ada", "Ada"), person("ann", "Ann")];
    return q
      ? { items: [...all, zoe].filter(({ fullName }) => fullName.toLowerCase().includes(q)), nextCursor: null, limit: 300 }
      : { items: all, nextCursor: "next", limit: 300 };
  }) as never);
});
afterEach(() => {
  cleanup();
  chosen.mockClear();
  find.mockClear();
});

it("asks for nobody before it opens", async () => {
  show("zoe");
  await waitFor(() => expect(field().value).toBe("Zoe"));
  expect(find).not.toHaveBeenCalled();
  fireEvent.click(field());
  await waitFor(() => expect(options()).toEqual([en.company.employees.nobody, "Zoezoe@acme.co", "Adaada@acme.co", "Annann@acme.co"]));
});

it("finds and chooses somebody who is on no loaded page", async () => {
  show();
  fireEvent.click(field());
  await waitFor(() => expect(options()).toHaveLength(2));
  type("zo");
  await waitFor(() => expect(options()).toEqual(["Zoezoe@acme.co"]));
  fireEvent.click(screen.getByRole("option"));
  expect(chosen).toHaveBeenLastCalledWith("zoe");
  await waitFor(() => expect(field().value).toBe("Zoe"));
});

it("keeps the chosen one when a search is left", async () => {
  show("zoe");
  await waitFor(() => expect(field().value).toBe("Zoe"));
  fireEvent.click(field());
  type("ad");
  await waitFor(() => expect(options()).toEqual(["Adaada@acme.co"]));
  fireEvent.blur(field());
  await waitFor(() => expect(field().value).toBe("Zoe"));
  expect(chosen).not.toHaveBeenCalled();
});

it("does not take a failure for an empty list, and tries again in place", async () => {
  find.mockRejectedValueOnce(new Error("away")).mockRejectedValueOnce(new Error("away"));
  show();
  fireEvent.click(field());
  const retry = await screen.findByRole("option", { name: /Try again/ }, { timeout: 3_000 });
  expect(screen.queryByText(en.company.employees.notFound)).toBeNull();
  fireEvent.click(retry);
  await waitFor(() => expect(options()).toEqual(["Adaada@acme.co", "Annann@acme.co"]));
  expect(chosen).not.toHaveBeenCalled();
});

it("does not say that nobody is chosen when the name does not come, and lets the choice be taken back", async () => {
  findOne.mockRejectedValue(new Error("away"));
  show("zoe");
  expect(field().value).toBe("…");
  fireEvent.click(field());
  fireEvent.click(await screen.findByRole("option", { name: en.company.employees.nobody }));
  expect(chosen).toHaveBeenLastCalledWith(null);
});
