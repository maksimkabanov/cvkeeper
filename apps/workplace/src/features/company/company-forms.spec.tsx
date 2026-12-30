// @vitest-environment happy-dom
import type { ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { AdminService, CompanyResumesService, EmployeesService, OffersService } from "@repo/api-client";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "../../locales/en.json";
import { InvitationDialog } from "../admin/components/invitation-dialog";
import { PlanDialog } from "../admin/components/plan-dialog";
import { QueryProvider } from "../queries/query-provider";
import { BrandForm } from "./brand-form";
import { EmployeeForm } from "./employee-form";
import type { Offer, OfferPerson } from "./offers/offers";
import { PersonForm } from "./offers/person-form";

vi.mock("./use-company", () => ({ useCompany: () => ({ reloadNamedBrand: () => undefined }) }));
vi.mock("../plans/offer-context", () => ({ usePlanOffer: () => ({ offerPlans: () => undefined }) }));
vi.mock("./logo", () => ({ LOGO_ACCEPT: "image/png", logoToDataUrl: async () => "data:logo" }));

const show = (form: ReactNode) =>
  render(
    <MemoryRouter>
      <MantineProvider env="test">
        <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
          <QueryProvider>{form}</QueryProvider>
        </I18nProvider>
      </MantineProvider>
    </MemoryRouter>,
  );
const input = (name: string) => document.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
const type = (name: string, value: string) => fireEvent.change(input(name), { target: { value } });
const submit = () => fireEvent.submit(document.querySelector("form")!);
const submitButton = () => document.querySelector<HTMLButtonElement>('button[type="submit"]')!;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("BrandForm", () => {
  it("saves the logo and the contacts, and can be saved again only after another change", async () => {
    vi.spyOn(CompanyResumesService, "anonymousResumesControllerBrand").mockResolvedValue({
      website: "a.example",
      email: "",
      phone: "",
    } as never);
    const save = vi.spyOn(CompanyResumesService, "anonymousResumesControllerSetBrand").mockResolvedValue({} as never);
    show(<BrandForm companyName="Acme" />);
    await waitFor(() => expect(input("company-website").value).toBe("a.example"));
    expect(submitButton().disabled).toBe(true);

    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [new File(["x"], "logo.png")] } });
    await screen.findByAltText("Acme");
    type("company-phone", "123");
    fireEvent.click(input("company-on-named"));
    submit();
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.calls[0]![0]).toEqual({
      logo: "data:logo",
      website: "a.example",
      email: "",
      phone: "123",
      onNamedResumes: true,
    });
    await waitFor(() => expect(submitButton().disabled).toBe(true));
    expect(input("company-phone").value).toBe("123");

    fireEvent.click(screen.getByText(en.company.brand.remove));
    await waitFor(() => expect(submitButton().disabled).toBe(false));
  });
});

describe("PersonForm", () => {
  const person = { id: "p", role: "Lead", summary: "", availableFrom: null, allocation: 50, rate: "", anonymous: true, alias: "A. B." };
  const offer = { id: "o", showRates: false } as Offer;

  it.each([
    ["keeps what is not touched", () => undefined, { allocation: 50, anonymous: true, alias: "A. B." }],
    ["sends an emptied share as none", () => type("person-allocation", ""), { allocation: null }],
    ["names the person again", () => fireEvent.click(screen.getByRole("switch")), { anonymous: false }],
  ])("%s", async (_, change, expected) => {
    const update = vi.spyOn(OffersService, "offersControllerUpdatePerson").mockResolvedValue({} as never);
    const onDone = vi.fn();
    show(
      <PersonForm
        offer={offer}
        person={person as unknown as OfferPerson}
        onDone={onDone}
        change={async (request) => void (await request())}
      />,
    );
    type("person-summary", "Ten years");
    change();
    submit();
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(update).toHaveBeenCalledWith(
      "o",
      "p",
      expect.objectContaining({ role: "Lead", summary: "Ten years", availableFrom: null, rate: "", ...expected }),
    );
  });
});

describe("EmployeeForm", () => {
  it("asks for an invitation only together with an email", async () => {
    vi.spyOn(EmployeesService, "employeesControllerCreate").mockResolvedValue({ id: "e" } as never);
    const onSaved = vi.fn();
    show(<EmployeeForm employee={undefined} onCancel={vi.fn()} mayInvite onSaved={onSaved} />);
    type("employee-name", " Ada ");
    type("employee-email", "ada@example.com");
    fireEvent.click(screen.getByRole("checkbox"));
    expect(screen.getByRole<HTMLInputElement>("checkbox").checked).toBe(true);
    type("employee-email", " ");
    expect(screen.getByRole<HTMLInputElement>("checkbox").checked).toBe(false);
    submit();
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith({ id: "e" }, false));
    expect(EmployeesService.employeesControllerCreate).toHaveBeenCalledWith({ fullName: "Ada", email: null });
  });
});

describe("plans given by an admin", () => {
  it("makes a link with the chosen plan and times", async () => {
    const make = vi.spyOn(AdminService, "adminControllerAddPlanInvitation").mockResolvedValue({} as never);
    show(<InvitationDialog initialPlan="AI" onMade={vi.fn()} onClose={vi.fn()} />);
    expect(input("plan").value).toBe("AI");
    const [duration, uses] = screen.getAllByRole("textbox");
    fireEvent.change(duration!, { target: { value: "7" } });
    fireEvent.change(uses!, { target: { value: "3" } });
    submit();
    await waitFor(() => expect(make).toHaveBeenCalled());
    expect(make.mock.calls[0]![0]).toEqual({
      plan: "AI",
      duration: { count: 7, unit: "MONTH" },
      maxUses: 3,
      openFor: { count: 1, unit: "MONTH" },
    });
  });

  it("gives a plan without an end", async () => {
    const give = vi.spyOn(AdminService, "adminControllerGivePlan").mockResolvedValue([]);
    const onChanged = vi.fn();
    show(<PlanDialog user={{ id: "u", plans: [] }} wanted="AI" onChanged={onChanged} onClose={vi.fn()} />);
    fireEvent.click(input("endless"));
    submit();
    await waitFor(() => expect(onChanged).toHaveBeenCalledWith([]));
    expect(give).toHaveBeenCalledWith("u", { plan: "AI" });
  });
});
