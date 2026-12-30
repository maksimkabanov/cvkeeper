import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";
import en from "../../locales/en.json";
import type { Results } from "../waiting-results/model/results";
import { WaitingResultsContext } from "../waiting-results/waiting-results-context";
import { OtherWaysButtons } from "./other-ways-to-add";

const show = (uploads: Results["uploads"]) =>
  renderToString(
    <MantineProvider>
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <MemoryRouter>
          <WaitingResultsContext.Provider
            value={{ results: { tailorings: [], uploads }, see: () => {}, reload: () => Promise.resolve() }}
          >
            <OtherWaysButtons />
          </WaitingResultsContext.Provider>
        </MemoryRouter>
      </I18nProvider>
    </MantineProvider>,
  );
const mark = (count: number) => `aria-label="${en.company.uploads.waiting.replace("{count}", String(count))}"`;

it("tells how many read files wait for a decision, and only those", () => {
  expect(show({ reading: 7, ready: 3, failed: 5 })).toContain(mark(3));
  expect(show({ reading: 7, ready: 0, failed: 5 })).not.toContain(mark(0));
});
