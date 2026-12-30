// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { EmployeesService } from "@repo/api-client";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import en from "../../../locales/en.json";
import { QueryProvider } from "../../queries/query-provider";
import { EmployeeFromProfile } from "./employee-from-profile";

vi.mock("../../plans/offer-context", () => ({ usePlanOffer: () => ({ offerPlans: vi.fn() }) }));

const bob = { id: "bob", fullName: "Bob Stone", email: "bob@acme.co" };
const alike = vi.spyOn(EmployeesService, "employeesControllerAlike");
const assign = vi.spyOn(EmployeesService, "employeesControllerAssignProfiles");
afterEach(cleanup);

it("makes nobody before the typed email is compared, and then names whose it is", async () => {
  alike.mockImplementation((async ({ people }: { people: { email?: string }[] }) => ({
    items: people.some(({ email }) => email === bob.email) ? [bob] : [],
    total: 1,
    limit: 5,
  })) as never);
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <EmployeeFromProfile profileId="p" resume={{ name: "Ada Lee" }} onClose={vi.fn()} onDone={vi.fn()} onTaken={vi.fn()} />
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );
  const email = await screen.findByLabelText(en.company.employees.email);
  const create = screen.getByRole<HTMLButtonElement>("button", { name: en.company.fromProfile.create });
  await waitFor(() => expect(create.disabled).toBe(false));

  fireEvent.change(email, { target: { value: bob.email } });
  expect(create.disabled).toBe(true);
  fireEvent.submit(create.closest("form")!);
  expect(assign).not.toHaveBeenCalled();
  expect(await screen.findByRole("radio", { name: bob.fullName })).toBeTruthy();
});
