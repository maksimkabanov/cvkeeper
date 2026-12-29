import { expect, type Page, type Request } from "@playwright/test";
import { test } from "./test";
import { createProfile, newAccount, signIn, signUp, type Account } from "./account";

/** Longer than the app puts off a request after a change (the preview, the preferences). */
const QUIET_MS = 1_000;

/**
 * Ends the session once the page asks the api for nothing: a request of its own would find the session gone before the
 * test does what it is about, and the sign-in would be over the button to press.
 */
async function loseSession(page: Page, act: () => Promise<void>): Promise<void> {
  const open = new Set<Request>();
  let lastChange = Date.now();
  const isOfApi = (request: Request) => new URL(request.url()).pathname.startsWith("/api/");
  const onStart = (request: Request) => {
    if (!isOfApi(request)) return;
    open.add(request);
    lastChange = Date.now();
  };
  const onEnd = (request: Request) => {
    if (open.delete(request)) lastChange = Date.now();
  };
  page.on("request", onStart).on("requestfinished", onEnd).on("requestfailed", onEnd);
  await act();
  await expect
    .poll(() => open.size === 0 && Date.now() - lastChange > QUIET_MS, { message: "no requests to the api" })
    .toBe(true);
  page.off("request", onStart).off("requestfinished", onEnd).off("requestfailed", onEnd);
  await page.context().clearCookies();
}

/** Signs up, starts a profile and loses the session with a name typed but not saved. */
async function loseSessionWhileEditing(page: Page, account: Account): Promise<void> {
  await signUp(page, account);
  await loseSession(page, async () => {
    await createProfile(page, "Analyst");
    await page.getByLabel("Full name").fill("Ada Lovelace");
  });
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
  const card = page.getByRole("button", { name: "Analyst" });
  await loseSession(page, async () => {
    await page.getByRole("button", { name: "Back to profiles" }).click();
    await expect(card).toBeVisible();
  });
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
