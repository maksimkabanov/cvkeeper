import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import en from "../../../locales/en.json";
import { createQueryClient } from "../../queries/query-client";
import type { HeldPlan } from "../model/held-plan";
import type { Offers } from "../model/offer";
import { OfferContext } from "../offer-context";
import { heldPlanQuery, planOffersQuery } from "../plan-queries";
import { MoreUses } from "./more-uses";

type Month = "free" | "requested" | "had";

const render = (held?: Pick<HeldPlan, "plan" | "company">, month: Month = "free") => {
  const client = createQueryClient();
  const ai = { plan: "AI", freeMonth: month !== "had", requested: month === "requested" };
  client.setQueryData(planOffersQuery.queryKey, { plans: [ai], companyPlans: [] } as unknown as Offers);
  if (held) client.setQueryData(heldPlanQuery.queryKey, held as HeldPlan);
  return renderToString(
    <MantineProvider>
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryClientProvider client={client}>
          <OfferContext.Provider value={{ offerPlans: () => {} }}>
            <MoreUses reason="The limit is used up." />
          </OfferContext.Provider>
        </QueryClientProvider>
      </I18nProvider>
    </MantineProvider>,
  );
};

it.each([
  ["a person is offered a free month", { plan: "FREE", company: false }, "free", en.plans.requestFree],
  ["who has asked for it sees that", { plan: "FREE", company: false }, "requested", en.plans.requested],
  ["who has had it is led to the plans", { plan: "FREE", company: false }, "had", en.plans.upgrade],
  ["a company is led to its own plans", { plan: "COMPANY_25", company: true }, "free", en.plans.upgrade],
] as const)("at the limit of AI actions %s", (_name, held, month, text) => {
  expect(render(held, month)).toContain(text);
});

it.each([
  ["with the best plan of a person", { plan: "AI", company: false }],
  ["with the best plan of a company", { plan: "COMPANY_300", company: true }],
  ["whose plan is not known yet", undefined],
] as const)("offers nothing to somebody %s", (_name, held) => {
  expect(render(held)).not.toContain("<button");
});
