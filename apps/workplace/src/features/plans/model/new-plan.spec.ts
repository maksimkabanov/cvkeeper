import { describe, expect, it } from "vitest";
import { newPlanToShow, type NewPlan } from "./new-plan";

const plans = (...codes: NewPlan["plan"][]) => codes.map((plan) => ({ plan, endsAt: null }));

describe("newPlanToShow", () => {
  it.each([
    ["the best of several", "AI", false, plans("AI", "PLUS"), { plan: "AI" }],
    ["one that waits for a better one", "AI", false, plans("PLUS"), { plan: "PLUS", after: "AI" }],
    ["that of the company, not that of its owner alone", "COMPANY_25", true, plans("AI", "COMPANY_25"), { plan: "COMPANY_25" }],
  ] as const)("shows %s", (_name, plan, company, given, shown) => {
    expect(newPlanToShow({ plan, company }, given)).toEqual({ ...shown, endsAt: null });
  });

  it("tells what follows only of the plan of now", () => {
    const held = { plan: "AI", company: false, next: { plan: "PLUS" } } as const;
    expect(newPlanToShow(held, plans("AI"))).toMatchObject({ next: { plan: "PLUS" } });
    expect(newPlanToShow(held, plans("PLUS"))).not.toHaveProperty("next");
  });

  it.each([
    ["the api does not know of yet", "FREE", false, plans("PLUS")],
    ["of a person whose limits are those of a company", "COMPANY_25", true, plans("AI")],
  ] as const)("shows none that %s", (_name, plan, company, given) => {
    expect(newPlanToShow({ plan, company }, given)).toBeUndefined();
  });
});
