import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { QueryProvider } from "../../queries/query-provider";
import en from "../../../locales/en.json";
import { OfferContext } from "../offer-context";
import { AccountPlan } from "./account-plan";

it("offers no plans before it is known whose limits these are", () => {
  const html = renderToString(
    <MantineProvider>
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <OfferContext.Provider value={{ offerPlans: () => {} }}>
            <AccountPlan />
          </OfferContext.Provider>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );
  expect(html).toContain(en.plans.yours);
  expect(html).not.toContain(en.plans.upgrade);
});
