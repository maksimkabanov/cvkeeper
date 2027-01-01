import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

/** Stands in for Sentry and keeps the project each event was sent to. */
describe("errors of browser apps with a DSN of their own", () => {
  const projects: string[] = [];
  let sentry: Server;
  let port: number;

  beforeAll(async () => {
    sentry = createServer((request, response) => {
      // /api/<project>/envelope/
      projects.push(request.url?.split("/")[2] ?? "");
      request.resume();
      request.on("end", () => response.end("{}"));
    });
    await new Promise<void>((resolve) =>
      sentry.listen(0, "127.0.0.1", resolve),
    );
    ({ port } = sentry.address() as AddressInfo);
  });

  afterAll(() => {
    sentry.close();
  });

  beforeEach(() => {
    projects.length = 0;
    // Each test starts the reports anew
    vi.resetModules();
    Reflect.deleteProperty(globalThis, Symbol.for("@repo/error-reporting"));
  });

  const dsn = (project: number) => `http://key@127.0.0.1:${port}/${project}`;

  const report = async (env: NodeJS.ProcessEnv) => {
    const reports = await import("./error-reports");
    reports.startErrorReports("api", env);
    reports.reportError(new Error("of the service"), { operation: "service" });
    reports.reportClientError(
      "workplace",
      { type: "TypeError", message: "of the browser", frames: [] },
      { operation: "render" },
    );
    await reports.flushErrorReports();
    return [...projects].sort();
  };

  it("sends them to SENTRY_CLIENT_DSN and the rest to SENTRY_DSN", async () => {
    expect(
      await report({ SENTRY_DSN: dsn(1), SENTRY_CLIENT_DSN: dsn(2) }),
    ).toEqual(["1", "2"]);
  });

  it("sends them to SENTRY_DSN when SENTRY_CLIENT_DSN is unset", async () => {
    expect(await report({ SENTRY_DSN: dsn(1) })).toEqual(["1", "1"]);
  });

  it("sends them to SENTRY_DSN when SENTRY_CLIENT_DSN is invalid", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(
      await report({ SENTRY_DSN: dsn(1), SENTRY_CLIENT_DSN: "not a dsn" }),
    ).toEqual(["1", "1"]);
    expect(error).toHaveBeenCalledWith(
      "SENTRY_CLIENT_DSN is not a valid DSN, errors are not reported",
    );
    error.mockRestore();
  });

  it("sends only them when SENTRY_DSN is unset", async () => {
    expect(await report({ SENTRY_CLIENT_DSN: dsn(2) })).toEqual(["2"]);
  });

  it("are on in every copy of the module once one has started them", async () => {
    (await import("./error-reports")).startErrorReports("web", {
      SENTRY_DSN: dsn(1),
    });
    vi.resetModules();
    const copy = await import("./error-reports");
    copy.reportError(new Error("in another bundle"));
    await copy.flushErrorReports();
    expect(projects).toEqual(["1"]);
  });
});
