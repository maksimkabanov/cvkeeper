import { MantineProvider, Modal, PillsInput, Select, Textarea, TextInput } from "@mantine/core";
import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { theme, themeWithCloseLabel } from "./theme";

const render = (field: ReactElement) =>
  renderToString(<MantineProvider theme={theme}>{field}</MantineProvider>);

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
});
