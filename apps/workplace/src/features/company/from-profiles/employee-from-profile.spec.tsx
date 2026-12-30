// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { EmployeesService } from "@repo/api-client";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import en from "../../../locales/en.json";
import { QueryProvider } from "../../queries/query-provider";
import { EmployeeFromProfile } from "./employee-from-profile";
import type { InResume } from "./resume-person";

vi.mock("../../plans/offer-context", () => ({ usePlanOffer: () => ({ offerPlans: vi.fn() }) }));

const bob = { id: "bob", fullName: "Bob Stone", email: "bob@acme.co" };
const alike = vi.spyOn(EmployeesService, "employeesControllerAlike");
const assign = vi.spyOn(EmployeesService, "employeesControllerAssignProfiles");
const missing = vi.spyOn(EmployeesService, "employeesControllerProfilesWithout");
afterEach(cleanup);

function show(resume?: InResume) {
  const onTaken = vi.fn();
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <EmployeeFromProfile profileId="p" resume={resume} onClose={vi.fn()} onDone={vi.fn()} onTaken={onTaken} />
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );
  return onTaken;
}

it("makes nobody before the typed email is compared, and then names whose it is", async () => {
  alike.mockImplementation((async ({ people }: { people: { email?: string }[] }) => ({
    items: people.some(({ email }) => email === bob.email) ? [bob] : [],
    total: 1,
    limit: 5,
  })) as never);
  show({ name: "Ada Lee" });
  const email = await screen.findByLabelText(en.company.employees.email);
  const create = screen.getByRole<HTMLButtonElement>("button", { name: en.company.fromProfile.create });
  await waitFor(() => expect(create.disabled).toBe(false));

  fireEvent.change(email, { target: { value: bob.email } });
  expect(create.disabled).toBe(true);
  fireEvent.submit(create.closest("form")!);
  expect(assign).not.toHaveBeenCalled();
  expect(await screen.findByRole("radio", { name: bob.fullName })).toBeTruthy();
});

it("asks about its own profile alone when the resume is not on the screen", async () => {
  alike.mockResolvedValue({ items: [], total: 0, limit: 5 });
  missing.mockResolvedValue([{ id: "p", title: "CV", name: "Ada Lee", email: null }]);
  show();
  expect((await screen.findByLabelText<HTMLInputElement>(en.company.employees.name)).value).toBe("Ada Lee");
  expect(missing).toHaveBeenCalledWith({ profileIds: ["p"] });
});

it("says that the profile has an employee by now", async () => {
  missing.mockResolvedValue([]);
  const onTaken = show();
  await waitFor(() => expect(onTaken).toHaveBeenCalled());
});
