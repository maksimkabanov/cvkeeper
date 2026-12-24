import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

const MAILPIT = "http://localhost:18025";
const SIGN_UP_WINDOW_MS = 61_000;

export type Account = { email: string; password: string };

type MailList = { messages: { ID: string }[] };

/** The code of the only email with a code sent to this address since `clearMail`. */
export async function codeFor(email: string): Promise<string> {
  let code: string | undefined;
  await expect
    .poll(
      async () => {
        const query = encodeURIComponent(`to:"${email}"`);
        const found = (await (await fetch(`${MAILPIT}/api/v1/search?query=${query}`)).json()) as MailList;
        const [latest] = found.messages;
        if (!latest) return undefined;
        const mail = (await (await fetch(`${MAILPIT}/api/v1/message/${latest.ID}`)).json()) as { Text: string };
        code = /\b\d{6}\b/.exec(mail.Text)?.[0];
        return code;
      },
      { message: `an email with a code for ${email}` },
    )
    .toBeDefined();
  return code!;
}

/** Forgets the emails so far, so that `codeFor` finds the next one. */
export async function clearMail(): Promise<void> {
  await fetch(`${MAILPIT}/api/v1/messages`, { method: "DELETE" });
}

export function newAccount(): Account {
  return { email: `e2e-${randomUUID()}@example.com`, password: randomUUID() };
}

/** Signs up on the page and confirms the email; ends in the empty list of profiles. */
export async function signUp(page: Page, account: Account): Promise<void> {
  await page.goto("/workplace/register");
  await page.getByLabel("Full name").fill("Ada Lovelace");
  await page.getByLabel("Email address").fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  const submit = page.getByRole("button", { name: "Create Account" });
  const code = page.getByLabel("Code from the email");
  const refused = page.getByText("Too many attempts");
  await submit.click();
  await expect(code.or(refused)).toBeVisible();
  if (await refused.isVisible()) {
    // auth takes 5 sign-ups a minute from one address
    test.setTimeout(test.info().timeout + SIGN_UP_WINDOW_MS);
    await page.waitForTimeout(SIGN_UP_WINDOW_MS);
    await submit.click();
  }
  await code.fill(await codeFor(account.email));
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByRole("heading", { name: "CV Profiles" })).toBeVisible();
}

export async function signIn(page: Page, { email, password }: Account): Promise<void> {
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
}

export async function signOut(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Sign In" })).toBeVisible();
}

/** Makes an empty profile from the list of profiles; ends in its editor. */
export async function createProfile(page: Page, title: string): Promise<void> {
  await page.getByRole("button", { name: "Blank profile" }).click();
  const names = page.getByRole("dialog");
  await names.getByLabel("Profile title").fill(title);
  await names.getByRole("button", { name: "Create" }).click();
}
