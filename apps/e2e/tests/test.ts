import { expect, test as base } from "@playwright/test";

/** Every test also fails when a page does what its Content-Security-Policy forbids, or would forbid once enforced. */
export const test = base.extend<{ policy: void }>({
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
