// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { ApiError, EmployeeSkillsService } from "@repo/api-client";
import { I18nProvider } from "@repo/i18n";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "../../../locales/en.json";
import { QueryProvider } from "../../queries/query-provider";
import { CompanyContext, type CompanyContextValue } from "../use-company";
import type { EmployeeSkill } from "./skill-levels-query";
import { SkillLevelsWindow } from "./skill-levels-window";
import { SkillProposalsSection } from "./skill-proposals-section";

const find = vi.spyOn(EmployeeSkillsService, "employeeSkillsControllerFind");
const findOwn = vi.spyOn(EmployeeSkillsService, "employeeSkillsControllerFindOwn");
const set = vi.spyOn(EmployeeSkillsService, "employeeSkillsControllerSet");
const propose = vi.spyOn(EmployeeSkillsService, "employeeSkillsControllerPropose");
const proposals = vi.spyOn(EmployeeSkillsService, "employeeSkillsControllerProposals");

const skill = (name: string, level: number | null, proposedLevel: number | null): EmployeeSkill => ({
  key: name.toLowerCase(),
  name,
  level,
  proposedLevel,
});
const ada = { id: "ada", fullName: "Ada" };

const show = (content: ReactNode, manages = true) =>
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <CompanyContext.Provider value={{ manages } as CompanyContextValue}>{content}</CompanyContext.Provider>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );
const button = (name: string) => screen.findByRole("button", { name });

beforeEach(() => {
  for (const spy of [find, findOwn, set, propose, proposals]) spy.mockReset();
  proposals.mockResolvedValue([]);
});
afterEach(cleanup);

it.each([
  ["approves", "Approve React: Advanced", { name: "React", level: 4, proposedLevel: 4 }],
  ["refuses", "Refuse React: Advanced", { name: "React", proposedLevel: 4 }],
])("a manager %s the level they see, before all others", async (_, name, body) => {
  find.mockResolvedValue({ skills: [skill("Go", 3, null), skill("React", 2, 4)] });
  set.mockResolvedValue({ skills: [skill("Go", 3, null), skill("React", 4, null)] });
  show(<SkillLevelsWindow employee={ada} onClose={() => {}} />);

  const decision = await button(name);
  expect(screen.getAllByRole("listitem")[0]?.textContent).toContain("React");
  fireEvent.click(decision);

  await waitFor(() => expect(screen.queryByRole("button", { name })).toBeNull());
  expect(set).toHaveBeenCalledWith("ada", body);
});

it("approves all at once, up to the first that has changed, which it shows anew", async () => {
  find.mockResolvedValue({ skills: [skill("Go", null, 3), skill("React", null, 4), skill("Vue", null, 5)] });
  set
    .mockResolvedValueOnce({ skills: [skill("Go", 3, null), skill("React", null, 4), skill("Vue", null, 5)] })
    .mockRejectedValue(
      new ApiError(
        { method: "PUT", url: "" },
        { url: "", ok: false, status: 409, statusText: "", body: { code: "SKILL_CHANGED" } },
        "",
      ),
    );
  show(<SkillLevelsWindow employee={ada} onClose={() => {}} />);

  fireEvent.click(await button("Approve all: 3"));

  await waitFor(() => expect(find).toHaveBeenCalledTimes(2));
  expect(set).toHaveBeenCalledTimes(2);
});

it("lets an employee propose a level and see that it waits", async () => {
  findOwn.mockResolvedValue({ skills: [skill("React", 2, null)] });
  propose.mockResolvedValue({ skills: [skill("React", 2, 4)] });
  show(<SkillLevelsWindow onClose={() => {}} />, false);

  fireEvent.click(await button("React: Elementary"));
  fireEvent.click(await screen.findByRole("menuitemradio", { name: /Advanced/ }));

  await button("React: Advanced");
  expect(screen.getByText("Waits for approval. Approved now: Elementary")).toBeTruthy();
  expect(propose).toHaveBeenCalledWith({ name: "React", level: 4 });
  expect(screen.queryByRole("button", { name: /Approve/ })).toBeNull();
});

it("keeps the window open after the last decision has emptied the section", async () => {
  proposals.mockResolvedValueOnce([{ employeeId: "ada", fullName: "Ada", count: 1 }]);
  find.mockResolvedValue({ skills: [skill("React", null, 4)] });
  set.mockResolvedValue({ skills: [skill("React", 4, null)] });
  show(<SkillProposalsSection />);

  fireEvent.click(await button("Ada · 1"));
  fireEvent.click(await button("Approve React: Advanced"));

  await waitFor(() => expect(screen.queryByText(en.company.skillLevels.listTitle)).toBeNull());
  await button("React: Advanced");
});
