import { ApiError } from "@repo/api-client";
import { describe, expect, it } from "vitest";
import { dayOf, endOf, moved, offerProblemOf, offerStateOf } from "./offers";

const refusal = (status: number, body?: object) =>
  new ApiError({ method: "POST", url: "" }, { url: "", ok: false, status, statusText: "", body }, "");

describe("offerStateOf", () => {
  const now = new Date("2027-01-10T12:00:00Z");
  const offer = { status: "OPEN", expiresAt: "2027-01-11T00:00:00Z", opens: true } as const;
  it.each([
    ["draft", { ...offer, status: "DRAFT", opens: false }],
    ["open", offer],
    ["blocked", { ...offer, opens: false }],
    ["over", { ...offer, expiresAt: "2027-01-10T12:00:00Z" }],
    ["closed", { ...offer, status: "CLOSED" }],
  ] as const)("is %s", (state, value) => {
    expect(offerStateOf(value, now)).toBe(state);
  });
});

it("keeps the day of an offer when it is saved and opened again", () => {
  expect(dayOf(endOf("2027-02-01"))).toBe("2027-02-01");
  expect(new Date(endOf("2027-02-01")).getHours()).toBe(23);
});

describe("moved", () => {
  it.each([
    ["b", -1, ["b", "a", "c"]],
    ["b", 1, ["a", "c", "b"]],
    ["a", -1, ["a", "b", "c"]],
    ["c", 1, ["a", "b", "c"]],
    ["x", 1, ["a", "b", "c"]],
  ] as const)("moves %s by %i", (id, by, order) => {
    expect(moved(["a", "b", "c"], id, by)).toEqual(order);
  });
});

describe("offerProblemOf", () => {
  it.each([
    [refusal(403, { code: "LIMIT_REACHED", metric: "offers", limit: 3 }), "company.offers.problems.limit"],
    [refusal(403, { code: "SHARING_BLOCKED" }), "share.blocked.text"],
    [refusal(409, { code: "OFFER_EMPTY" }), "company.offers.problems.empty"],
    [refusal(409, { code: "OFFER_FULL" }), "company.offers.problems.full"],
    [refusal(409, { code: "OFFERS_TOO_LARGE" }), "company.offers.problems.tooLarge"],
    [refusal(404), "company.offers.problems.gone"],
    [refusal(400), "company.offers.problems.invalid"],
    [refusal(500), "profiles.errorGeneric"],
    [new Error("offline"), "profiles.errorGeneric"],
  ])("explains %o", (error, key) => {
    expect(offerProblemOf(error).key).toBe(key);
  });
});
