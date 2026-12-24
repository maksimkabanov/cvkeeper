import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { newAccount, signUp } from "./account";

test("a profile is made, saved and downloaded as a PDF", async ({ page }) => {
  await signUp(page, newAccount());

  await page.getByRole("button", { name: "Blank profile" }).click();
  const names = page.getByRole("dialog");
  await names.getByLabel("Profile title").fill("Analyst");
  await names.getByRole("button", { name: "Create" }).click();

  const name = page.getByLabel("Full name");
  await name.fill("Ada Lovelace");
  await expect(page.getByText("Unsaved", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Unsaved", { exact: true })).toBeHidden();

  await page.reload();
  await expect(name).toHaveValue("Ada Lovelace");

  // On the page itself, with a form over it, and back
  await page.getByText("Page", { exact: true }).click();
  const shown = page.locator("main iframe").contentFrame().getByText("Ada Lovelace").first();
  const form = page.getByRole("dialog").getByLabel("Full name");
  await expect(async () => {
    // What takes the click lies over the frame, and only once the page is laid out
    await shown.click({ force: true });
    await expect(form).toHaveValue("Ada Lovelace", { timeout: 1000 });
  }).toPass();
  await page.keyboard.press("Escape");
  await page.getByText("Form", { exact: true }).click();
  await expect(name).toHaveValue("Ada Lovelace");

  await page.getByRole("button", { name: "Print", exact: true }).click();
  const print = page.getByRole("dialog");
  await expect(print.locator("iframe").contentFrame().getByText("Ada Lovelace").first()).toBeVisible();
  const downloaded = page.waitForEvent("download");
  await print.getByRole("button", { name: "Download PDF" }).click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toMatch(/\.pdf$/);
  const pdf = await readFile(await file.path());
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.length).toBeGreaterThan(1000);
});
