import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from "vitest";

const ORIGIN = "https://site.example";

const errorAt = (file: string) => {
  const error = new TypeError("boom");
  error.stack = `TypeError: boom\n    at show (${ORIGIN}${file}:1:20)`;
  return error;
};

describe("installErrorReports", () => {
  let page: EventTarget;
  let fetch: Mock;

  /** Opens the page at this address, with the reports on. */
  const open = async (pathname: string) => {
    vi.stubGlobal("location", { origin: ORIGIN, pathname });
    vi.resetModules();
    (await import("./browser-errors")).installErrorReports();
  };
  const fail = (error: unknown) =>
    page.dispatchEvent(Object.assign(new Event("error"), { error }));
  const sent = () =>
    fetch.mock.calls.map(
      ([, { body }]) => JSON.parse(body as string) as Record<string, unknown>,
    );

  beforeEach(() => {
    page = new EventTarget();
    fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("window", page);
    vi.stubGlobal("navigator", { onLine: true });
    vi.stubGlobal("fetch", fetch);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("sends an error of the site through api", async () => {
    await open("/ru/faq");
    fail(errorAt("/_next/static/chunks/0~a.js"));
    expect(fetch.mock.calls[0]?.[0]).toBe("/api/site-errors");
    expect(sent()).toEqual([
      {
        type: "TypeError",
        message: "boom",
        frames: [
          {
            filename: "/_next/static/chunks/0~a.js",
            function: "show",
            lineno: 1,
            colno: 20,
          },
        ],
        operation: "error",
        route: "/faq",
      },
    ]);
  });

  it.each([
    ["/", "/"],
    ["/es", "/"],
    ["/en/business/features", "/business/features"],
    // The address is the key to the resume, or names its owner
    ["/r/2Syf4M7oT8FUSCoe-_x1Zw", "/r/:code"],
    ["/r/jane-doe/backend", "/r/:code"],
    ["/o/2Syf4M7oT8FUSCoe-_x1Zw", "/o/:code"],
    ["/en/jane-doe", "/:missing"],
  ])("names the page %s as %s", async (pathname, route) => {
    await open(pathname);
    fail(errorAt("/_next/static/chunks/0~a.js"));
    expect(sent()[0]?.route).toBe(route);
  });

  it("sends nothing of a script inside a page, whose address may be a key", async () => {
    await open("/r/jane-doe/backend");
    fail(errorAt("/r/jane-doe/backend"));
    expect(fetch).not.toHaveBeenCalled();
  });
});
