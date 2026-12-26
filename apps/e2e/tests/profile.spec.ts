import { readFile } from "node:fs/promises";
import { expect } from "@playwright/test";
import { test } from "./test";
import { createProfile, newAccount, signUp } from "./account";

test("a profile is made, saved and downloaded as a PDF", async ({ page }) => {
  await signUp(page, newAccount());

  await createProfile(page, "Analyst");

  // As given at the sign-up
  const name = page.getByLabel("Full name");
  await expect(name).toHaveValue("Ada Lovelace");
  await expect(page.getByText("Unsaved", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Unsaved", { exact: true })).toBeHidden();

  await page.reload();
  await expect(name).toHaveValue("Ada Lovelace");

  // On the page itself, with a form over it, and back
  await page.getByRole("button", { name: "Show all sections" }).click();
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

  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toMatch(/\.pdf$/);
  const pdf = await readFile(await file.path());
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.length).toBeGreaterThan(1000);
});

test("a profile opens on its page, and its look is saved with it", async ({ page }) => {
  await signUp(page, newAccount());
  const made = await page.request.post("/api/profile-data", {
    data: { title: "Analyst", content: { basics: { name: "Ada Lovelace", label: "Analyst" } } },
  });
  expect(made.status()).toBe(201);
  const { id } = (await made.json()) as { id: string };

  await page.goto(`/workplace/profiles/${id}`);
  await expect(page.locator("main iframe").contentFrame().getByText("Ada Lovelace").first()).toBeVisible();
  const unsaved = page.getByText("Unsaved", { exact: true });
  await expect(unsaved).toBeHidden();

  const openLook = page.getByRole("button", { name: "Template and settings" });
  const templates = page.getByRole("dialog").getByRole("radiogroup", { name: "Template", exact: true });
  const chosen = templates.getByRole("radio", { checked: true });
  await openLook.click();
  const before = await chosen.innerText();
  await page.getByRole("button", { name: "Other templates" }).click();
  await templates.getByRole("radio", { checked: false }).last().click();
  await expect(chosen).not.toHaveText(before, { useInnerText: true });
  const after = await chosen.innerText();
  await page.keyboard.press("Escape");
  await expect(unsaved).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(unsaved).toBeHidden();

  const stored = (await (await page.request.get(`/api/profile-data/${id}`)).json()) as { look: { templateId: string } };
  expect(stored.look.templateId).toBeTruthy();
  await page.reload();
  await openLook.click();
  await expect(chosen).toHaveText(after, { useInnerText: true });
});

test("a refused save leads to the field to fix on a phone, through two folded cards", async ({ page }) => {
  await signUp(page, newAccount());
  // Lists of four start folded: the jobs, and the projects in one of them
  const work = Array.from({ length: 4 }, (_, index) => ({ id: `w${index}`, name: `Company ${index}` }));
  const projects = work.map((_, index) => ({ name: `Project ${index}`, workId: "w3" }));
  const made = await page.request.post("/api/profile-data", {
    data: { title: "Analyst", content: { work, projects } },
  });
  expect(made.status()).toBe(201);
  const { id } = (await made.json()) as { id: string };

  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto(`/workplace/profiles/${id}?section=work`);
  // The name begins so: a mark of an error may follow, and the handle that drags the card has it at the end
  const job = page.getByRole("button", { name: /^Company 3/ });
  const project = page.getByRole("button", { name: /^Project 3/ });
  // The one of the project: it comes after that of the job
  const address = page.getByLabel("Website").last();
  await job.click();
  await project.click();
  await address.fill("not a link");
  await project.click();
  await expect(project).toHaveAttribute("aria-expanded", "false");
  await job.click();
  await expect(project).toBeHidden();

  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(address).toBeFocused();
  await expect(address).toHaveValue("not a link");
  await expect(address).toBeInViewport();
  await expect(page.getByText("Enter a full link starting with")).toBeInViewport();
});
