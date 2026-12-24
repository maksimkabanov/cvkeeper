import { describe, expect, it } from "vitest";
import { ApiError } from "@repo/api-client";
import { openLinksOf, shareProblemOf, withoutHidden, type HideablePart, type ResumeLink } from "./api";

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

describe("openLinksOf", () => {
  const items = [
    { id: "a", profileDataId: "one" },
    { id: "b", profileDataId: "two" },
  ] as ResumeLink[];

  it.each([
    ["the links of the profile only", false, ["a"]],
    ["none when the user may not share", true, []],
  ])("are %s", (_what, blocked, ids) => {
    expect(openLinksOf({ items, blocked }, "one").map(({ id }) => id)).toEqual(ids);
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
