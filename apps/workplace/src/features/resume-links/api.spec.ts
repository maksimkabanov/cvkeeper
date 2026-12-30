import { describe, expect, it } from "vitest";
import { ApiError } from "@repo/api-client";
import {
  hiddenChange,
  shareProblemOf,
  withoutHidden,
  type HideablePart,
} from "./api";

const failure = (status: number, body: unknown) =>
  new ApiError(
    { method: "POST", url: "/api/resume-links" },
    { url: "", ok: false, status, statusText: "", body },
    "failed",
  );

const LIMIT = { code: "LIMIT_REACHED", metric: "links", limit: 5 };

describe("shareProblemOf", () => {
  it.each([
    ["a block", failure(403, { code: "SHARING_BLOCKED" }), "blocked"],
    ["the limit of links", failure(403, LIMIT), { limit: 5 }],
    ["another limit", failure(403, { ...LIMIT, metric: "profiles" }), undefined],
    ["another refusal", failure(403, undefined), undefined],
    ["a failure of the server", failure(500, LIMIT), undefined],
    ["no connection", new Error("offline"), undefined],
  ])("tells %s", (_what, error, problem) => {
    expect(shareProblemOf(error)).toEqual(problem);
  });
});

describe("hiddenChange", () => {
  it("names only what the user changed", () => {
    expect(hiddenChange(["phone", "photo"], ["photo", "email"])).toEqual({ hide: ["email"], show: ["phone"] });
  });
});

describe("withoutHidden", () => {
  const basics = { name: "Jane", phone: "+34 600", email: "jane@example.com", image: "data:image/png;base64,AA" };
  const references = [{ name: "John" }];
  const work = [{ name: "Acme" }];

  it.each<[HideablePart, object]>([
    ["phone", { basics: { ...basics, phone: undefined }, references, work }],
    ["email", { basics: { ...basics, email: undefined }, references, work }],
    ["photo", { basics: { ...basics, image: undefined }, references, work }],
    ["references", { basics, work }],
  ])("shows the owner a resume without the hidden %s, and all the rest", (part, shown) => {
    expect(withoutHidden({ basics, references, work }, [part])).toEqual(shown);
  });
});
