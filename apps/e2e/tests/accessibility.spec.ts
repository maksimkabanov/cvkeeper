import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { test } from "./test";
import { createProfile, newAccount, signUp } from "./account";

/** What keeps people from using the page, by the rules of WCAG 2.2 A and AA. */
async function barriersOf(page: Page): Promise<string[]> {
  // What fades in or out has pale texts meanwhile. A loader turns for ever and is not waited for
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(({ playState, effect }) => playState !== "running" || effect?.getComputedTiming().endTime === Infinity),
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    // The resume itself: its look is up to the template
    .exclude("iframe")
    .analyze();
  return violations
    .filter(({ impact }) => impact === "serious" || impact === "critical")
    .flatMap(({ id, nodes }) => nodes.map(({ target, failureSummary }) => `${id}: ${target.join(" ")} ${failureSummary}`));
}

for (const { name, address, ready } of [
  { name: "home page", address: "/", ready: (page: Page) => page.getByRole("heading", { level: 1 }) },
  { name: "page for companies", address: "/business", ready: (page: Page) => page.getByRole("button", { name: "Send the request" }) },
  { name: "features for companies", address: "/business/features", ready: (page: Page) => page.getByRole("heading", { level: 1 }) },
  { name: "features", address: "/faq", ready: (page: Page) => page.getByRole("searchbox") },
  { name: "sign-in form", address: "/workplace/login", ready: (page: Page) => page.getByRole("button", { name: "Sign In" }) },
]) {
  test(`the ${name} has no barriers`, async ({ page }) => {
    await page.goto(address);
    await expect(ready(page)).toBeVisible();
    expect(await barriersOf(page)).toEqual([]);
  });
}

test("the workplace has no barriers and is used from the keyboard", async ({ page }) => {
  await signUp(page, newAccount());
  await expect(page.getByRole("button", { name: "Start from scratch" })).toBeVisible();
  expect.soft(await barriersOf(page), "the list of profiles").toEqual([]);

  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "CV Profiles" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  await createProfile(page, "Analyst");
  await page.getByLabel("Full name").fill("Ada Lovelace");
  expect.soft(await barriersOf(page), "the guide of a new profile").toEqual([]);
  await page.getByRole("button", { name: "Ready" }).click();
  await expect(page.getByRole("heading", { name: "Here is your resume" })).toBeVisible();
  expect.soft(await barriersOf(page), "the end of the guide").toEqual([]);
  await page.getByRole("button", { name: "Show all sections" }).click();
  await expect(page.getByLabel("Full name")).toBeVisible();
  expect.soft(await barriersOf(page), "the profile editor").toEqual([]);

  // On the page itself: an entry is reached, changed and left without a mouse
  await page.getByText("Page", { exact: true }).click();
  const basics = page.getByRole("button", { name: "Edit: Basics" });
  await basics.press("Enter");
  const form = page.getByRole("dialog", { name: "Basics" });
  await expect(form.getByLabel("Full name")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(form.locator(":focus")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(basics).toBeFocused();
  expect.soft(await barriersOf(page), "the page of the profile editor").toEqual([]);

  await page.getByRole("button", { name: "Template and settings" }).click();
  const look = page.getByRole("dialog", { name: "Template and settings" });
  await expect(look.getByRole("radio").first()).toBeVisible();
  // While it fades in, its texts are pale
  await expect(look).toHaveCSS("opacity", "1");
  expect.soft(await barriersOf(page), "the look of the resume").toEqual([]);

  await look.getByRole("button", { name: "Compare templates" }).click();
  const compared = page.getByRole("dialog", { name: "Compare templates" });
  await expect(compared.locator("iframe").first().contentFrame().getByRole("heading").first()).toBeVisible();
  await expect(compared).toHaveCSS("opacity", "1");
  expect.soft(await barriersOf(page), "the resume in every template").toEqual([]);

  await page.goto("/workplace/links");
  await expect(page.getByRole("heading", { level: 1, name: "Links" })).toBeVisible();
  expect.soft(await barriersOf(page), "the links").toEqual([]);

  await page.goto("/workplace/experience");
  await page.getByRole("button", { name: "Start with a blank page" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Work", exact: true })).toBeVisible();
  expect.soft(await barriersOf(page), "the experience").toEqual([]);

  await page.getByRole("link", { name: "Skills" }).click();
  await expect(page.getByRole("button", { name: "Add skills" })).toBeVisible();
  expect.soft(await barriersOf(page), "the skills").toEqual([]);

  await page.goto("/workplace/vacancies");
  await expect(page.getByRole("heading", { level: 1, name: "Vacancies" })).toBeVisible();
  await expect(page.getByText("Nothing here yet.")).toBeVisible();
  expect.soft(await barriersOf(page), "the vacancies").toEqual([]);
});
