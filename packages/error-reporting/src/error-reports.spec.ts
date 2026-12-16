import "reflect-metadata";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Module,
  Param,
  Post,
  ServiceUnavailableException,
} from "@nestjs/common";
import type { INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { flushErrorReports, reportError, startErrorReports } from "./index";
import { useErrorReports } from "./error-reports.filter";

@Controller("people")
class PeopleController {
  @Get(":id/busy")
  busy() {
    throw new ServiceUnavailableException();
  }

  @Get(":id/forbidden")
  forbidden() {
    throw new ForbiddenException();
  }

  @Post(":id")
  save(@Param("id") id: string, @Body() body: object) {
    throw new Error(`cannot save ${id} ${JSON.stringify(body)}`);
  }
}

@Module({ controllers: [PeopleController] })
class TestModule {}

/** Stands in for Sentry and keeps what it was sent. */
describe("error reports", () => {
  const envelopes: string[] = [];
  let sentry: Server;
  let app: INestApplication;
  let url: string;

  beforeAll(async () => {
    sentry = createServer((request, response) => {
      const chunks: Buffer[] = [];
      request.on("data", (chunk: Buffer) => chunks.push(chunk));
      request.on("end", () => {
        envelopes.push(Buffer.concat(chunks).toString());
        response.end("{}");
      });
    });
    await new Promise<void>((resolve) => sentry.listen(0, "127.0.0.1", resolve));

    app = await NestFactory.create(TestModule, { logger: false });
    useErrorReports(app);
    await app.listen(0, "127.0.0.1");
    url = await app.getUrl();

    reportError(new Error("before the start, goes nowhere"));
    const { port } = sentry.address() as AddressInfo;
    startErrorReports("api", {
      SENTRY_DSN: `http://key@127.0.0.1:${port}/1`,
      SENTRY_RELEASE: "sha-123",
      NODE_ENV: "production",
    });
  });

  afterAll(async () => {
    await app.close();
    sentry.close();
  });

  beforeEach(() => {
    envelopes.length = 0;
  });

  /** The events sent so far: the last line of each envelope. */
  const events = async () => {
    await flushErrorReports();
    return envelopes.map(
      (envelope) =>
        JSON.parse(envelope.trim().split("\n").at(-1) ?? "") as Record<
          string,
          unknown
        >,
    );
  };

  it("reports a failed request by its route, without its data", async () => {
    const response = await fetch(`${url}/people/alex-id?q=alex-query`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: "access_token=alex-token",
        "user-agent": "alex-browser",
      },
      body: JSON.stringify({ name: "alex-body" }),
    });
    // The answer is the one Nest gives without the filter
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      statusCode: 500,
      message: "Internal server error",
    });

    const [event] = await events();
    expect(event).toMatchObject({
      release: "sha-123",
      environment: "production",
      tags: { service: "api", method: "POST", route: "/people/:id" },
      exception: { values: [{ type: "Error" }] },
    });
    expect(envelopes.join()).not.toMatch(/alex/i);
  });

  it("sends only the fields it means to", async () => {
    reportError(new Error("alex"), { operation: "send-mail" });
    const [event] = await events();
    // A new field here needs a look at what it can hold
    expect(Object.keys(event ?? {}).sort()).toEqual([
      "contexts",
      "environment",
      "event_id",
      "exception",
      "level",
      "platform",
      "release",
      "sdk",
      "tags",
      "timestamp",
    ]);
    expect(Object.keys(event?.contexts as object).sort()).toEqual(["trace"]);
  });

  it("does not report refusals and a busy service", async () => {
    expect((await fetch(`${url}/people/1/forbidden`)).status).toBe(403);
    expect((await fetch(`${url}/people/1/busy`)).status).toBe(503);
    expect((await fetch(`${url}/nowhere`)).status).toBe(404);
    const broken = await fetch(`${url}/people/1`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{",
    });
    expect(broken.status).toBe(400);
    expect(await events()).toEqual([]);
  });

  it("reports the same error once, however often it happens", async () => {
    for (let i = 0; i < 3; i += 1) {
      reportError(new Error("again"), { operation: "repeated" });
    }
    expect(await events()).toHaveLength(1);
  });
});
