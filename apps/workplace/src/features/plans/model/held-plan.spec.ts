import { describe, expect, it } from "vitest";
import { hasPlan, limitLines, offerView, openRequests } from "./held-plan";
import type { PlanCode } from "./offer";

describe("hasPlan", () => {
  it.each([
    ["FREE", "PLUS", false],
    ["PLUS", "PLUS", true],
    ["PLUS", "AI", false],
    ["AI", "PLUS", true],
    ["FREE", "COMPANY_25", false],
    ["COMPANY_100", "COMPANY_25", true],
    ["COMPANY_100", "COMPANY_300", false],
  ] as const)("%s covers %s: %s", (held, plan, covered) => {
    expect(hasPlan(held, plan)).toBe(covered);
  });
});

describe("openRequests", () => {
  const offer = (plan: PlanCode, requestedAt: string | null) => ({
    plan,
    priceCents: 100,
    requested: requestedAt !== null,
    requestedAt,
    freeMonth: false,
  });
  const asked = "2026-12-26T10:00:00.000Z";
  const offers = {
    plans: [offer("PLUS", asked), offer("AI", asked)],
    companyPlans: [offer("COMPANY_25", asked), offer("COMPANY_100", null)],
  };

  it.each([
    ["FREE", false, ["PLUS", "AI"]],
    ["PLUS", false, ["AI"]],
    ["AI", false, []],
    ["FREE", true, ["COMPANY_25"]],
  ] as const)("with %s, of a company: %s, waits for %j", (plan, company, waiting) => {
    expect(openRequests({ plan, company }, offers).map((request) => request.plan)).toEqual(waiting);
  });
});

describe("limitLines", () => {
  it("tells a limit of a day from one of a month, and shows more profiles than Free allows", () => {
    const month = { limit: 3, days: 30, remaining: 1 };
    const lines = limitLines({
      limits: {
        profiles: { limit: 10, used: 12 },
        links: { limit: 5, used: 0 },
        parses: month,
        prints: { limit: 20, days: 1, remaining: 7 },
        aiActions: month,
      },
    });
    expect(lines.map(({ metric, key }) => [metric, key])).toEqual([
      ["profiles", "used"],
      ["links", "used"],
      ["prints", "leftToday"],
      ["parses", "left"],
      ["aiActions", "left"],
    ]);
    expect(lines[0]?.values).toEqual({ used: 12, limit: 10 });
  });
});

describe("limitLines of a company", () => {
  it("begins with its employees", () => {
    const flow = { limit: 3, days: 30, remaining: 1 };
    const stock = { limit: 10, used: 1 };
    const limits = { profiles: stock, links: stock, parses: flow, prints: flow, aiActions: flow };
    expect(limitLines({ limits: { ...limits, employees: { limit: 25, used: 7 } } })[0]).toEqual({
      metric: "employees",
      key: "used",
      values: { used: 7, limit: 25 },
    });
  });
});

describe("offerView", () => {
  const person = { company: false };
  it.each([
    ["nothing is known yet", { failed: false }, "loading"],
    ["whose limits these are is not known yet", { plans: [], failed: false }, "loading"],
    ["whose limits these are could not be loaded", { plans: [], failed: true }, "failed"],
    ["the plans could not be loaded", { held: person, failed: true }, "failed"],
    ["both came, the last one late", { held: person, plans: [], failed: true }, "plans"],
  ])("when %s", (_name, known, view) => {
    expect(offerView(known)).toBe(view);
  });
});
