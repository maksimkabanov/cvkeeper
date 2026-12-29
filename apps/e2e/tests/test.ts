import { randomBytes } from "node:crypto";
import { expect, test as base } from "@playwright/test";

/**
 * Every test comes from an address of its own, as the limits of sign-ups and sign-ins count by it: no test waits for the
 * minute another one has used up. It also fails when a page does what its Content-Security-Policy forbids.
 */
export const test = base.extend<{ policy: void }>({
  // Playwright takes only a pattern here, though the fixture needs none
  // eslint-disable-next-line no-empty-pattern
  extraHTTPHeaders: async ({}, use) => {
    const net = randomBytes(4).toString("hex");
    // The api believes the gateway, and the gateway passes on what it is told. The range is for documentation; the limits
    // count all of a /64 as one.
    await use({ "X-Forwarded-For": `2001:db8:${net.slice(0, 4)}:${net.slice(4)}::1` });
  },
  policy: [
    async ({ context }, use) => {
      const violations: string[] = [];
      context.on("console", (message) => {
        if (message.text().includes("Content Security Policy")) violations.push(message.text());
      });
      await use();
      expect(violations).toEqual([]);
    },
    { auto: true },
  ],
});
