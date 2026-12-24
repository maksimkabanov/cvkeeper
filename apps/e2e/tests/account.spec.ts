import { expect } from "@playwright/test";
import { test } from "./test";
import { clearMail, codeFor, newAccount, signIn, signOut, signUp } from "./account";

test("a new user signs up, signs out and signs in again", async ({ page }) => {
  const account = newAccount();
  await signUp(page, account);

  await signOut(page);
  await signIn(page, { ...account, password: "not the password" });
  await expect(page.getByRole("alert")).toHaveText("Invalid email or password");

  await signIn(page, account);
  await expect(page.getByRole("heading", { name: "CV Profiles" })).toBeVisible();
});

test("a forgotten password is replaced with a code from the email", async ({ page }) => {
  const account = newAccount();
  await signUp(page, account);
  await signOut(page);
  await clearMail();

  await page.goto("/workplace/reset-password");
  await page.getByLabel("Email address").fill(account.email);
  await page.getByRole("button", { name: "Send code" }).click();
  const changed = { ...account, password: `${account.password}-new` };
  await page.getByLabel("Code from the email").fill(await codeFor(account.email));
  await page.getByLabel("New password", { exact: true }).fill(changed.password);
  await page.getByLabel("Repeat the new password").fill(changed.password);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByRole("heading", { name: "CV Profiles" })).toBeVisible();

  await signOut(page);
  await signIn(page, account);
  await expect(page.getByRole("alert")).toHaveText("Invalid email or password");
  await signIn(page, changed);
  await expect(page.getByRole("heading", { name: "CV Profiles" })).toBeVisible();
});
