import { expect, type Page } from "@playwright/test";
import { test } from "./test";
import { createProfile, newAccount, signIn, signUp, type Account } from "./account";

/** Signs up, starts a profile and loses the session with a name typed but not saved. */
async function loseSessionWhileEditing(page: Page, account: Account): Promise<void> {
  await signUp(page, account);
  const preview = page.waitForResponse((response) => response.url().endsWith("/api/render/preview"));
  await createProfile(page, "Analyst");
  await page.getByLabel("Full name").fill("Ada Lovelace");
  // The app stores the language of a new account a moment after the sign-up: that request would meet the lost session
  // before "Save" does
  await expect
    .poll(async () => ((await (await page.request.get("/api/preferences")).json()) as { language: unknown }).language)
    .toBe("en");
  // So would the preview, which is asked for a moment after the profile opens
  await preview;
  await page.context().clearCookies();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Your session has ended" })).toBeVisible();
}

test("unsaved changes outlive a lost session", async ({ page }) => {
  const account = newAccount();
  await loseSessionWhileEditing(page, account);

  await signIn(page, account);
  await expect(page.getByRole("dialog")).toBeHidden();
  const name = page.getByLabel("Full name");
  await expect(name).toHaveValue("Ada Lovelace");

  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Unsaved", { exact: true })).toBeHidden();
  await page.reload();
  await expect(name).toHaveValue("Ada Lovelace");

  // A page that could not load opens after the sign-in
  await page.getByRole("button", { name: "Back to profiles" }).click();
  const card = page.getByRole("button", { name: "Analyst" });
  await expect(card).toBeVisible();
  await page.context().clearCookies();
  await card.click();
  await signIn(page, account);
  await expect(name).toHaveValue("Ada Lovelace");

  // A reload keeps the changes too, also when it comes to a sign-in
  page.on("dialog", (dialog) => void dialog.accept());
  await name.fill("Ada King");
  await page.context().clearCookies();
  await page.reload();
  await signIn(page, account);
  await expect(name).toHaveValue("Ada King");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Unsaved", { exact: true })).toBeHidden();
  await page.reload();
  await expect(name).toHaveValue("Ada King");
});

test("another account does not get the page of a lost session", async ({ page, browser }) => {
  const other = newAccount();
  const elsewhere = await browser.newContext();
  await signUp(await elsewhere.newPage(), other);
  await elsewhere.close();
  await loseSessionWhileEditing(page, newAccount());

  await signIn(page, other);
  await expect(page.getByRole("heading", { name: "CV Profiles" })).toBeVisible();
  await expect(page.getByText("Analyst")).toBeHidden();
});
