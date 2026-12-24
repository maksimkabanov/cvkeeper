import { MantineProvider } from "@mantine/core";
import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "@repo/i18n";
import en from "../../../locales/en.json";
import { RESUME_SECTIONS, type CatalogTemplate } from "../model/settings";
import { SectionOrder } from "./section-order";
import { FoldedTemplatePicker } from "./template-picker";

const render = (element: ReactElement) =>
  renderToString(
    <I18nProvider initialLocale="en" initialDictionary={en} loadDictionary={async () => en}>
      <MantineProvider>{element}</MantineProvider>
    </I18nProvider>,
  );

const templates = ["First", "Second", "Third"].map((name) => ({
  id: name.toLowerCase(),
  settings: {},
  locales: { en: { name, description: "" } },
})) as unknown as CatalogTemplate[];

describe("FoldedTemplatePicker", () => {
  it.each([
    { chosen: "second", shown: ["Second"], button: true },
    // Gone from the catalog: the user has to pick another one
    { chosen: "gone", shown: ["First", "Second", "Third"], button: false },
  ])("opens with $shown when $chosen is chosen", ({ chosen, shown, button }) => {
    const html = render(
      <FoldedTemplatePicker templates={templates} value={chosen} locale="en" onChange={() => {}} />,
    );
    expect(["First", "Second", "Third"].filter((name) => html.includes(name))).toEqual(shown);
    expect(html.includes('aria-expanded="false"')).toBe(button);
  });
});

describe("SectionOrder", () => {
  it.each([
    { name: "default", order: [...RESUME_SECTIONS], changed: false },
    { name: "changed", order: [...RESUME_SECTIONS].reverse(), changed: true },
  ])("opens folded and offers a reset only of a changed order: $name", ({ order, changed }) => {
    const html = render(
      <SectionOrder
        order={order}
        content={{ work: [{ name: "Acme" }], skills: [{ name: "Go" }] }}
        onChange={() => {}}
      />,
    );
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain("Drag to reorder");
    expect(html.includes("Changed")).toBe(changed);
    expect(html.includes("Reset")).toBe(changed);
  });
});
