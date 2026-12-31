import { describe, expect, it } from "vitest";
import { authPageOf, destinationOf, sharedResumeOf, signedOutRedirect } from "./auth-pages";

const at = (address: string, state: unknown = null) => {
  const { pathname, search, hash } = new URL(address, "http://localhost");
  return { pathname, search, hash, state };
};

describe("authPageOf", () => {
  it("knows the addresses of the forms", () => {
    expect(authPageOf("/login")).toBe("login");
    expect(authPageOf("/register/")).toBe("register");
    expect(authPageOf("/reset-password")).toBe("forgot");
  });

  it("knows no form at other addresses", () => {
    expect(authPageOf("/")).toBeUndefined();
    expect(authPageOf("/profiles/login")).toBeUndefined();
  });
});

describe("destinationOf", () => {
  it("keeps the address of a page that asked for the sign-in", () => {
    expect(destinationOf(at("/profiles/42?view=page#work"))).toBe(
      "/profiles/42?view=page#work",
    );
  });

  it("returns from a form to the page it was opened from", () => {
    expect(destinationOf(at("/register", { from: "/profiles/42" }))).toBe(
      "/profiles/42",
    );
  });

  it("leads to the profiles from a form opened by its address", () => {
    expect(destinationOf(at("/login"))).toBe("/profiles");
    expect(destinationOf(at("/register?import=pdf"))).toBe(
      "/profiles?import=pdf",
    );
    expect(destinationOf(at("/login", { from: 1 }))).toBe("/profiles");
  });
});

describe("sharedResumeOf", () => {
  it.each([
    ["/login#/r/2Syf4M7oT8FUSCoe-_x1Zw", "/r/2Syf4M7oT8FUSCoe-_x1Zw"],
    ["/register#/r/abc", "/r/abc"],
    ["/login#/r/jane-doe/backend", "/r/jane-doe/backend"],
    ["/login#/r/jane-doe/backend/more", undefined],
    ["/login#/o/2Syf4M7oT8FUSCoe-_x1Zw", "/o/2Syf4M7oT8FUSCoe-_x1Zw"],
    ["/login#/x/abc", undefined],
    ["/login", undefined],
    ["/login#//evil.example", undefined],
    ["/login#/r/..%2F..%2Fapi", undefined],
    ["/login#/r//evil.example", undefined],
    ["/login#/r/abc/../../workplace", undefined],
    ["/login#https://evil.example/r/abc", undefined],
    ["/profiles/42#/r/abc", undefined],
  ])("%s leads to %s", (address, resume) => {
    expect(sharedResumeOf(at(address))).toBe(resume);
  });

  it("is kept on the way to another form", () => {
    expect(sharedResumeOf(at("/register", { resume: "/r/abc" }))).toBe("/r/abc");
    expect(sharedResumeOf(at("/register", { resume: "//evil.example" }))).toBeUndefined();
    expect(sharedResumeOf(at("/register", { resume: undefined }))).toBeUndefined();
  });
});

describe("signedOutRedirect", () => {
  it("leaves pages and forms at their address", () => {
    expect(signedOutRedirect(at("/profiles/42"))).toBeUndefined();
    expect(signedOutRedirect(at("/register"))).toBeUndefined();
  });

  it("moves the bare workplace to the sign-in", () => {
    expect(signedOutRedirect(at("/"))).toEqual({
      to: "/login",
      from: "/profiles",
    });
  });

  it("moves the former sign-up links to the sign-up", () => {
    expect(signedOutRedirect(at("/?signup"))).toEqual({
      to: "/register",
      from: "/profiles",
    });
    expect(signedOutRedirect(at("/profiles?signup&import=pdf"))).toEqual({
      to: "/register",
      from: "/profiles?import=pdf",
    });
  });
});
