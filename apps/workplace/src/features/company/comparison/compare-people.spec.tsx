// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { EmployeeSkillsService, PeopleService } from "@repo/api-client";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { strFromU8, unzipSync } from "fflate";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "../../../locales/en.json";
import { FileContext } from "../../downloads/save-file-context";
import { QueryProvider } from "../../queries/query-provider";
import { ComparePeople } from "./compare-people";
import type { ComparedSkill } from "./comparison";

const compare = vi.spyOn(PeopleService, "peopleControllerCompare");
const saveFile = vi.fn();
const nothing: ComparedSkill = {
  level: null,
  proposedLevel: null,
  named: false,
  months: 0,
  current: false,
  lastUsed: null,
};

beforeEach(() => {
  compare.mockReset().mockImplementation((({ employeeIds, skills = ["Go"] }: { employeeIds: string[]; skills?: string[] }) =>
    Promise.resolve({
      skills,
      others: ["Rust"],
      people: employeeIds.map((id) => ({
        id,
        fullName: `Person ${id}`,
        skills: skills.map(() =>
          id === "a"
            ? { ...nothing, level: 4, named: true, months: 14, lastUsed: "2022-03" }
            : { ...nothing, proposedLevel: 2, named: true, months: 3, current: true },
        ),
      })),
    })) as never);
});
afterEach(cleanup);

function Address() {
  return <output data-testid="address">{useLocation().search}</output>;
}

const show = (address: string) =>
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <MemoryRouter initialEntries={[`/employees/compare${address}`]}>
            <FileContext.Provider value={{ saveFile }}>
              <ComparePeople />
            </FileContext.Provider>
            <Address />
          </MemoryRouter>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );

describe("ComparePeople", () => {
  it("tells an approved level from a proposed one", async () => {
    show("?people=a,b");
    const [, first, second] = within(await screen.findByRole("table")).getAllByRole("row");
    expect(first!.textContent).toContain("Advanced1 year 2 months · Mar 2022");
    expect(second!.textContent).toContain("Level not setProposes: Elementary3 months · now");
  });

  it("adds a technology to the address and leaves the others whole", async () => {
    show("?people=a&skill=AWS+(S3,+Lambda)&skill=Go");
    await screen.findByRole("columnheader", { name: "Go" });
    expect(compare.mock.calls[0]![0]).toEqual({ employeeIds: ["a"], skills: ["AWS (S3, Lambda)", "Go"] });
    const input = screen.getByRole("combobox", { name: en.company.search.skills });
    // Mantine ignores what is written into a field without the focus
    act(() => input.focus());
    fireEvent.change(input, { target: { value: "C++" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await screen.findByRole("columnheader", { name: "C++" });
    expect(screen.getByTestId("address").textContent).toBe(
      "?people=a&skill=AWS+%28S3%2C+Lambda%29&skill=Go&skill=C%2B%2B",
    );
  });

  it("lets the api choose the technologies at first", async () => {
    show("?people=a");
    await screen.findByRole("columnheader", { name: "Go" });
    expect(compare.mock.calls[0]![0]).toEqual({ employeeIds: ["a"] });
  });

  it("reads all profiles again once, however many levels were approved", async () => {
    const skill = (name: string, proposedLevel: number | null) => ({ key: name, name, level: null, proposedLevel });
    vi.spyOn(EmployeeSkillsService, "employeeSkillsControllerFind").mockResolvedValue({
      skills: [skill("Go", 3), skill("Rust", 2)],
    } as never);
    const set = vi
      .spyOn(EmployeeSkillsService, "employeeSkillsControllerSet")
      .mockResolvedValue({ skills: [skill("Go", null), skill("Rust", null)] } as never);
    show("?people=a");
    fireEvent.click(await screen.findByRole("button", { name: /Person a/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Approve all: 2" }));
    await waitFor(() => expect(set).toHaveBeenCalledTimes(2));
    expect(compare).toHaveBeenCalledTimes(1);
    fireEvent.click(within(screen.getByRole("dialog")).getAllByRole("button")[0]!);
    await waitFor(() => expect(compare).toHaveBeenCalledTimes(2));
  });

  it("gives what is on the screen as an Excel file", async () => {
    show("?people=a,b");
    fireEvent.click(await screen.findByRole("button", { name: en.company.compare.export }));
    const { name, blob } = saveFile.mock.calls[0]![0] as { name: string; blob: Blob };
    expect(name).toBe("Compare people.xlsx");
    const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
    const rowsOf = (sheet: number) =>
      [
        ...new DOMParser()
          .parseFromString(strFromU8(files[`xl/worksheets/sheet${sheet}.xml`]!), "text/xml")
          .querySelectorAll("row"),
      ].map((row) => [...row.children].map((cell) => cell.textContent));
    expect(rowsOf(1)).toEqual([
      ["Employee", "Go"],
      ["Person a", "Advanced\n1 year 2 months · Mar 2022"],
      ["Person b", "Level not set\nProposes: Elementary\n3 months · now"],
    ]);
    // Empty cells are left out
    expect(rowsOf(2).slice(1)).toEqual([
      ["Person a", "Go", "4", "Advanced", "yes", "yes", "1.2", "2022-03", "no"],
      ["Person b", "Go", "no", "2", "yes", "0.3", "yes"],
    ]);
  });

  it("asks nothing without people", async () => {
    show("");
    expect(screen.getByText(en.company.compare.nobody)).toBeTruthy();
    await waitFor(() => expect(compare).not.toHaveBeenCalled());
  });
});
