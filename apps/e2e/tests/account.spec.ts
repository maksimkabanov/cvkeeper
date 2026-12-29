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

test("an email and a password are changed on the account page", async ({ page }) => {
  const account = newAccount();
  const changed = newAccount();
  await signUp(page, account);
  await page.goto("/workplace/account");

  // A closed form keeps nothing of what was typed, and the keyboard goes on from its button
  const openPassword = page.getByRole("button", { name: "Change password" });
  await openPassword.click();
  const current = page.getByLabel("Current password", { exact: true });
  await expect(current).toBeFocused();
  await current.fill(account.password);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(openPassword).toBeFocused();
  await openPassword.click();
  await expect(current).toHaveValue("");

  await current.fill("not the password");
  await page.getByLabel("New password", { exact: true }).fill(changed.password);
  await page.getByLabel("Repeat the new password").fill(changed.password);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Wrong password")).toBeVisible();
  await current.fill(account.password);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed.")).toBeVisible();
  await expect(current).toBeHidden();

  await page.getByRole("button", { name: "Change email" }).click();
  await expect(page.getByLabel("New email")).toBeFocused();
  await page.getByLabel("New email").fill(changed.email);
  await current.fill(changed.password);
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("Code from the email").fill(await codeFor(changed.email));
  await page.getByRole("button", { name: "Change email" }).click();
  await expect(page.getByText("Email changed.")).toBeVisible();
  await expect(page.getByRole("main").getByText(changed.email, { exact: true })).toBeVisible();

  await signOut(page);
  await signIn(page, changed);
  await expect(page.getByRole("heading", { name: "CV Profiles" })).toBeVisible();
});
