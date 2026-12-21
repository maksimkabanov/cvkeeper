import { describe, expect, it } from "vitest";
import { feedbackPageOf } from "./page-address";

describe("feedbackPageOf", () => {
  it.each([
    ["/profiles", "", "/profiles"],
    ["/profiles/cmj3k2x9q0001", "?view=page", "/profiles/:id?view=page"],
    ["/profiles/cmj3k2x9q0001", "?section=work", "/profiles/:id?section=work"],
    ["/profiles/cmj3k2x9q0001", "?section=work&view=page", "/profiles/:id?view=page"],
  ])("names %s%s as %s", (pathname, search, page) => {
    expect(feedbackPageOf(pathname, search)).toBe(page);
  });

  it("leaves out ids and anything typed", () => {
    expect(feedbackPageOf("/profiles/replace", "?find=My%20Company&profile=cmj3k2x9q0001")).toBe(
      "/profiles/replace",
    );
    expect(feedbackPageOf("/profiles", "?view=John%20Smith")).toBe("/profiles");
  });
});
