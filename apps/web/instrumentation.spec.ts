import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { flushErrorReports } from "@repo/error-reporting/reports";
import type { NextRequest } from "next/server";
import { onRequestError, register } from "./instrumentation";
import { proxy } from "./proxy";

/** Stands in for Sentry and keeps what it was sent. */
const envelopes: string[] = [];
let sentry: Server;
const before = {
  uncaughtException: process.listeners("uncaughtException"),
  unhandledRejection: process.listeners("unhandledRejection"),
};

beforeAll(async () => {
  sentry = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk: Buffer) => (body += chunk.toString()));
    request.on("end", () => {
      envelopes.push(body);
      response.end("{}");
    });
  });
  await new Promise<void>((resolve) => sentry.listen(0, "127.0.0.1", resolve));
  const { port } = sentry.address() as AddressInfo;
  vi.stubEnv("SENTRY_DSN", `http://key@127.0.0.1:${port}/1`);
  await register();
});

beforeEach(() => void (envelopes.length = 0));

afterAll(() => {
  vi.unstubAllEnvs();
  sentry.close();
  for (const listener of process.listeners("unhandledRejection"))
    if (!before.unhandledRejection.includes(listener))
      process.off("unhandledRejection", listener);
  for (const listener of process.listeners("uncaughtException"))
    if (!before.uncaughtException.includes(listener))
      process.off("uncaughtException", listener);
});

const sent = async () => {
  await flushErrorReports();
  return envelopes.map(
    (envelope) =>
      JSON.parse(envelope.trim().split("\n").at(-1) ?? "") as object,
  );
};

const request = {
  path: "/r/jane-doe/backend?from=alex",
  method: "GET",
  headers: { cookie: "access_token=alex" },
};
const context = {
  routerKind: "App Router",
  routePath: "/[locale]/r",
  routeType: "render",
  renderSource: "react-server-components",
  revalidateReason: undefined,
} as const;

it("reports a failed page by its pattern, without the address and the headers", async () => {
  await onRequestError(new Error("alex"), request, context);
  expect(await sent()).toMatchObject([
    {
      tags: {
        service: "web",
        operation: "render",
        method: "GET",
        route: "/[locale]/r",
      },
    },
  ]);
  expect(envelopes.join()).not.toMatch(/alex|jane|backend/);
});

it("names no address when the proxy fails", async () => {
  const failing = {
    method: "GET",
    get nextUrl(): never {
      throw new Error("/r/jane-doe/backend");
    },
  } as unknown as NextRequest;
  expect(() => proxy(failing)).toThrow();
  expect(await sent()).toMatchObject([
    { tags: { service: "web", operation: "proxy", method: "GET" } },
  ]);
  expect(envelopes.join()).not.toMatch(/jane|backend/);
});

it("reports an error nobody caught, and the server goes on", async () => {
  const exit = vi.spyOn(process, "exit").mockReturnValue(undefined as never);
  for (const listener of process.listeners("unhandledRejection"))
    if (!before.unhandledRejection.includes(listener))
      listener(new Error("late"), Promise.resolve());
  expect(await sent()).toMatchObject([
    { tags: { service: "web", operation: "unhandled-rejection" } },
  ]);
  expect(exit).not.toHaveBeenCalled();
  exit.mockRestore();
});
