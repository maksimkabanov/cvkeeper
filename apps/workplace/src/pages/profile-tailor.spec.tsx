// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { AuthService, LettersService, PlanService, ProfileDataService, TailoringService, VacanciesService } from "@repo/api-client";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CompanyContext, type CompanyContextValue } from "../features/company/use-company";
import { LimitContext } from "../features/name-limit/name-limit-context";
import { OfferContext } from "../features/plans/offer-context";
import { QueryProvider } from "../features/queries/query-provider";
import en from "../locales/en.json";
import { ProfileTailorPage } from "./profile-tailor";

const USED_UP = { enabled: true, limit: 1, days: 30, remaining: 0, refusal: { metric: "aiActions", availableAt: "2027-02-01T00:00:00.000Z" } };
const status = vi.spyOn(TailoringService, "tailoringControllerStatus");
vi.spyOn(ProfileDataService, "profileDataControllerFindOne").mockResolvedValue({ id: "p", title: "CV", content: {}, updatedAt: "" } as never);
vi.spyOn(VacanciesService, "vacanciesControllerOne").mockImplementation((async (id: string) => ({ text: `Text of ${id}` })) as never);
vi.spyOn(LettersService, "lettersControllerLastVacancy").mockResolvedValue({ text: "The last one" } as never);
// Without them no plan is offered beside the refusal
vi.spyOn(PlanService, "planControllerPlan").mockRejectedValue(new Error("off"));
vi.spyOn(AuthService, "authControllerPlanOffers").mockRejectedValue(new Error("off"));

const open = (state?: object) =>
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <CompanyContext.Provider value={{ mayEdit: true, manages: false } as CompanyContextValue}>
            <OfferContext.Provider value={{ offerPlans: vi.fn() }}>
              <LimitContext.Provider value={{ tellNameLimit: () => "" }}>
                <RouterProvider
                  router={createMemoryRouter([{ path: "/profiles/:id/tailor", element: <ProfileTailorPage /> }], {
                    initialEntries: [{ pathname: "/profiles/p/tailor", state }],
                  })}
                />
              </LimitContext.Provider>
            </OfferContext.Provider>
          </CompanyContext.Provider>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );
const field = () => screen.findByRole<HTMLTextAreaElement>("textbox", { name: /Vacancy text/ });
const isOffered = () => !screen.getByRole("button", { name: en.tailor.start }).hasAttribute("disabled");

beforeEach(() => void status.mockReset().mockResolvedValue({ ...USED_UP, coveredVacancyId: "picked" } as never));
afterEach(cleanup);

it("lets the vacancy a resume was picked for through a used up limit, until its text is another one", async () => {
  open();
  const vacancy = await field();
  await waitFor(() => expect(vacancy.value).toBe("Text of picked"));
  screen.getByText(en.tailor.covered);
  expect(isOffered()).toBe(true);

  fireEvent.change(vacancy, { target: { value: "Another vacancy" } });
  expect(screen.queryByText(en.tailor.covered)).toBeNull();
  expect(isOffered()).toBe(false);
});

it("promises nothing for another vacancy of the list", async () => {
  open({ vacancyId: "other" });
  const vacancy = await field();
  await waitFor(() => expect(vacancy.value).toBe("Text of other"));
  expect(screen.queryByText(en.tailor.covered)).toBeNull();
  expect(isOffered()).toBe(false);
});
