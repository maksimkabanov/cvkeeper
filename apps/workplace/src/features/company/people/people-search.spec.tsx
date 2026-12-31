// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { PeopleService } from "@repo/api-client";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import en from "../../../locales/en.json";
import { FileContext } from "../../downloads/save-file-context";
import { QueryProvider } from "../../queries/query-provider";
import { ComparePeople } from "../comparison/compare-people";
import { PeopleSearch } from "./people-search";

afterEach(cleanup);

it("compares those who have an employee, and brings back everybody chosen", async () => {
  const person = (id: string, employee: object | null) => ({
    employee,
    levels: [{ name: "Go", level: null }],
    profiles: [{ id, title: id, project: "", name: null, label: null, updatedAt: "", language: null, skills: [] }],
  });
  vi.spyOn(PeopleService, "peopleControllerSearch").mockResolvedValue({
    items: [person("p1", { id: "e1", fullName: "Ada" }), person("p2", null)],
    total: 2,
    withoutLevel: [],
    withoutLevelTotal: 0,
  } as never);
  const compare = vi
    .spyOn(PeopleService, "peopleControllerCompare")
    .mockResolvedValue({ skills: [], others: [], people: [] } as never);
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <MemoryRouter initialEntries={["/employees/search?skill=Go"]}>
            <Routes>
              <Route path="/employees/search" element={<PeopleSearch />} />
              <Route
                path="/employees/compare"
                element={
                  <FileContext.Provider value={{ saveFile: vi.fn() }}>
                    <ComparePeople />
                  </FileContext.Provider>
                }
              />
            </Routes>
          </MemoryRouter>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );
  for (const box of await screen.findAllByRole("checkbox")) fireEvent.click(box);

  fireEvent.click(screen.getByRole("button", { name: "Compare · 1 of 2" }));
  await screen.findByRole("heading", { name: en.company.compare.heading });
  expect(compare.mock.calls[0]![0]).toEqual({ employeeIds: ["e1"], skills: ["Go"] });

  fireEvent.click(screen.getByRole("button", { name: en.company.search.heading }));
  expect((await screen.findAllByRole<HTMLInputElement>("checkbox")).map(({ checked }) => checked)).toEqual([true, true]);
});
