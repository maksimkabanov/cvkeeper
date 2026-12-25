import { ApiError } from "@repo/api-client";
import { describe, expect, it } from "vitest";
import { joinCodeOf, joinProblemOf } from "./join-problem";

describe("joinCodeOf", () => {
  it.each([
    ["/join", "#abc_1-2", "abc_1-2"],
    ["/join/", "#abc", "abc"],
    ["/join", "", ""],
    ["/profiles", "#abc", undefined],
  ])("finds in %s%s the code %s", (pathname, hash, code) => {
    expect(joinCodeOf({ pathname, hash })).toBe(code);
  });
});

describe("joinProblemOf", () => {
  it.each([
    [404, undefined, "unknown"],
    [410, undefined, "closed"],
    [409, "EMAIL_TAKEN", "taken"],
    [409, "HAS_ACCOUNT", "closed"],
    [429, undefined, undefined],
    [503, undefined, undefined],
  ])("takes %i %s for %s", (status, code, problem) => {
    const answer = { url: "", ok: false, status, statusText: "", body: { code } };
    expect(joinProblemOf(new ApiError({ method: "POST", url: "" }, answer, ""))).toBe(problem);
  });
});
