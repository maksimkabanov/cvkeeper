import {
  DEFAULT_THEME,
  defaultCssVariablesResolver,
  MantineProvider,
  mergeMantineTheme,
  Modal,
  PillsInput,
  Select,
  Textarea,
  TextInput,
} from "@mantine/core";
import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readableColors, theme, themeWithCloseLabel } from "./theme";

const render = (field: ReactElement) =>
  renderToString(<MantineProvider theme={theme}>{field}</MantineProvider>);

const fullTheme = mergeMantineTheme(DEFAULT_THEME, theme);
const defaults = defaultCssVariablesResolver(fullTheme);
const colors: Record<string, string> = { ...defaults.variables, ...defaults.light, ...readableColors(fullTheme).light };

/** The colour behind a variable, as #rrggbb. */
const hexOf = (value: string): string => {
  const name = /^var\((.+)\)$/.exec(value)?.[1];
  return name ? hexOf(colors[name] ?? "") : value;
};

const luminance = (hex: string) => {
  const [r = NaN, g = NaN, b = NaN] = [1, 3, 5].map((at) => {
    const part = parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** By the formula of WCAG. */
const contrast = (one: string, other: string) => {
  const [dark = NaN, light = NaN] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
};

describe("theme", () => {
  // iOS Safari zooms in on focus of a field with a font smaller than 16px (md)
  it.each([
    ["TextInput", () => <TextInput label="Title" />],
    ["Textarea", () => <Textarea label="Summary" />],
    ["Select", () => <Select label="Level" data={["A", "B"]} />],
    [
      "PillsInput",
      () => (
        <PillsInput label="Tags">
          <PillsInput.Field />
        </PillsInput>
      ),
    ],
  ])("gives %s the md font size", (_name, field) => {
    const html = render(field());
    expect(html).toContain("--input-fz:var(--mantine-font-size-md)");
    expect(html).not.toContain("--input-fz:var(--mantine-font-size-sm)");
  });

  it("names the close button of a window that does not name it itself", () => {
    const html = renderToString(
      <MantineProvider theme={themeWithCloseLabel("Fermer")}>
        <Modal opened onClose={() => {}} title="Window" withinPortal={false} />
      </MantineProvider>,
    );
    expect(html).toContain('aria-label="Fermer"');
  });

  // The second background is that of what is selected
  it.each([
    ["the client of a profile", "--mantine-color-gray-outline", "#ffffff"],
    ["the client of a profile", "--mantine-color-gray-outline", "#f1f3f5"],
    ["a pale text", "--mantine-color-dimmed", "#ffffff"],
    ["a pale text", "--mantine-color-dimmed", "#f1f3f5"],
  ])("makes %s (%s) readable on %s", (_name, variable, background) => {
    expect(contrast(hexOf(`var(${variable})`), background)).toBeGreaterThanOrEqual(4.5);
  });
});
