import { describe, expect, it } from "vitest";
import en from "../../../locales/en.json";
import es from "../../../locales/es.json";
import ru from "../../../locales/ru.json";
import { PLAN_FEATURES, priceText, sourceOfPdfProblem } from "./offer";

describe("priceText", () => {
  it("writes cents as euros in the format of the language", () => {
    expect(priceText(399, "en")).toBe("€3.99");
    expect(priceText(1199, "ru").replace(/\s/g, " ")).toBe("11,99 €");
  });
});

describe("sourceOfPdfProblem", () => {
  it("offers plans only for limits that a plan raises", () => {
    expect(sourceOfPdfProblem("limit")).toBe("PARSES");
    expect(sourceOfPdfProblem("profiles")).toBe("PROFILES");
    for (const key of ["attempts", "serviceLimit", "busy", "WRONG_FORMAT"]) {
      expect(sourceOfPdfProblem(key)).toBeUndefined();
    }
  });
});

describe("PLAN_FEATURES", () => {
  it.each(Object.entries({ en, es, ru }))("has a text for every promise: %s", (_, { plans }) => {
    for (const plan of Object.keys(PLAN_FEATURES) as (keyof typeof PLAN_FEATURES)[]) {
      expect(Object.keys(plans[plan].features)).toEqual([...PLAN_FEATURES[plan]]);
    }
  });
});
