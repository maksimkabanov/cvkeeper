import { ApiError } from "@repo/api-client";
import { AxiosError } from "axios";
import { describe, expect, it } from "vitest";
import { describeError, routeOf } from "./describe-error";

const ORIGIN = "https://cvkeeper.example";

const errorWith = (stack: string, message = "boom", name = "TypeError") => {
  const error = new Error(message);
  error.name = name;
  error.stack = stack;
  return error;
};

describe("describeError", () => {
  it("reads the calls of Chromium, innermost last, without the site", () => {
    const report = describeError(
      errorWith(
        [
          "TypeError: boom",
          `    at Editor (${ORIGIN}/workplace/assets/index-abc.js:1:200)`,
          `    at ${ORIGIN}/workplace/assets/index-abc.js:2:30`,
        ].join("\n"),
      ),
      ORIGIN,
    );
    expect(report).toEqual({
      type: "TypeError",
      message: "boom",
      frames: [
        {
          filename: "/workplace/assets/index-abc.js",
          function: "",
          lineno: 2,
          colno: 30,
        },
        {
          filename: "/workplace/assets/index-abc.js",
          function: "Editor",
          lineno: 1,
          colno: 200,
        },
      ],
    });
  });

  it("reads the calls of Firefox and Safari, and drops the query", () => {
    const report = describeError(
      errorWith(`Editor/<@${ORIGIN}/workplace/assets/index-abc.js?v=1:1:200\n`),
      ORIGIN,
    );
    expect(report?.frames).toEqual([
      {
        filename: "/workplace/assets/index-abc.js",
        function: "Editor/<",
        lineno: 1,
        colno: 200,
      },
    ]);
  });

  it("does not take a line of the message for a call", () => {
    const message = `bad\n    at Alex (${ORIGIN}/workplace/alex.js:1:1)`;
    const report = describeError(
      errorWith(`TypeError: ${message}`, message),
      ORIGIN,
    );
    expect(report?.frames).toEqual([]);
  });

  it("keeps only the calls of this site", () => {
    const report = describeError(
      errorWith(
        [
          "    at inject (chrome-extension://abc/content.js:1:1)",
          `    at load (${ORIGIN}/workplace/assets/index-abc.js:3:4)`,
        ].join("\n"),
      ),
      ORIGIN,
    );
    expect(report?.frames.map((frame) => frame.function)).toEqual(["load"]);
  });

  it("ignores errors of code that is not ours", () => {
    const stack = "    at inject (chrome-extension://abc/content.js:1:1)";
    expect(describeError(errorWith(stack), ORIGIN)).toBeUndefined();
  });

  it("ignores failed requests, cancelled work and browser noise", () => {
    expect(
      describeError(
        new ApiError(
          { method: "GET", url: "/api/x" },
          { url: "/api/x", ok: false, status: 500, statusText: "", body: null },
          "Internal",
        ),
        ORIGIN,
      ),
    ).toBeUndefined();
    expect(
      describeError(new AxiosError("Network Error"), ORIGIN),
    ).toBeUndefined();
    expect(
      describeError(new DOMException("stopped", "AbortError"), ORIGIN),
    ).toBeUndefined();
    expect(
      describeError(
        new Error(
          "ResizeObserver loop completed with undelivered notifications.",
        ),
        ORIGIN,
      ),
    ).toBeUndefined();
  });

  it("cuts the values of the app off a React production error", () => {
    const report = describeError(
      errorWith(
        `    at render (${ORIGIN}/workplace/assets/index-abc.js:1:1)`,
        "Minified React error #418; visit https://react.dev/errors/418?args[]=Alex",
        "Error",
      ),
      ORIGIN,
    );
    expect(report?.message).toBe("Minified React error #418");
  });

  it("says nothing about a thrown value that is not an error", () => {
    expect(describeError({ email: "alex@example.com" }, ORIGIN)).toEqual({
      type: "NonError",
      message: "",
      frames: [],
    });
  });
});

describe("routeOf", () => {
  it.each([
    ["/workplace/profiles", "/profiles"],
    [
      "/ru/workplace/profiles/0f8a6c2e-1b2c-4d5e-9f00-123456789abc",
      "/profiles/:id",
    ],
    ["/workplace/profiles/replace", "/profiles/replace"],
    ["/workplace", "/"],
  ])("turns %s into %s", (pathname, route) => {
    expect(routeOf(pathname)).toBe(route);
  });
});
