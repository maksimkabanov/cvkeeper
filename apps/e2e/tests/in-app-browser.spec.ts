import { readFile } from "node:fs/promises";
import { expect } from "@playwright/test";
import { test } from "./test";
import { newAccount, signUp } from "./account";

test.use({
  viewport: { width: 375, height: 812 },
  userAgent:
    "Mozilla/5.0 (Linux; Android 15; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36 [LinkedInApp]",
});

test("a PDF can be kept in the browser of an app, which ignores blob links", async ({ page }) => {
  // Android gives the pages inside apps no share menu
  await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));
  const questions: string[] = [];
  page.on("dialog", (dialog) => {
    questions.push(dialog.type());
    void dialog.accept();
  });
  await signUp(page, newAccount());

  await page.getByRole("button", { name: "Blank profile" }).click();
  const names = page.getByRole("dialog");
  await names.getByLabel("Profile title").fill("Analyst");
  await names.getByRole("button", { name: "Create" }).click();
  await page.getByLabel("Full name").fill("Ada Lovelace");

  await page.getByRole("button", { name: "Print", exact: true }).click();
  await page.getByRole("button", { name: "Download PDF" }).click();
  const ready = page.getByRole("dialog", { name: "Your file is ready" });
  const downloaded = page.waitForEvent("download");
  await ready.getByRole("button", { name: "Open the PDF" }).click();
  const file = await downloaded;

  expect(file.url()).toMatch(/\/api\/prints\/jobs\/[^/]+\/pdf$/);
  const pdf = await readFile(await file.path());
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  // The page and its unsaved edits are still there
  expect(questions).toEqual([]);
  await expect(ready).toBeVisible();
  // Only the window closes, not the print dialog under it
  await page.keyboard.press("Escape");
  await expect(ready).toBeHidden();
  await expect(page.getByRole("button", { name: "Download PDF" })).toBeVisible();
});
