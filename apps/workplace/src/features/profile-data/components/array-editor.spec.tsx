import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import en from "../../../locales/en.json";
import type { JsonResume } from "../model/types";
import { validateResume } from "../model/validate";
import { ResumeFormProvider } from "./resume-form";
import { SectionForm } from "./sections";

const render = (content: JsonResume) =>
  renderToString(
    <MantineProvider>
      <I18nProvider resources={{ en, es: en, fr: en, pt: en, ru: en }} initialLocale="en">
        <ResumeFormProvider
          content={content}
          change={() => undefined}
          update={() => undefined}
          replaced={0}
          issues={validateResume(content)}
          trackJsonDraft={() => () => undefined}
        >
          <SectionForm id="work" />
        </ResumeFormProvider>
      </I18nProvider>
    </MantineProvider>,
  );

/** Whether each card is open, in their order. */
const cards = (html: string) =>
  [...html.matchAll(/aria-expanded="(true|false)"[^>]*>(?=<div)/g)].map(([, open]) => open === "true");

const jobs = Array.from({ length: 4 }, (_, index) => ({ id: `w${index}`, name: `Company ${index}` }));

describe("ArrayEditor", () => {
  it.each([
    ["starts a long list collapsed", { work: jobs }, [false, false, false, false]],
    [
      "opens the card with an issue",
      { work: jobs.map((job, index) => (index === 2 ? { ...job, url: "not a link" } : job)) },
      [false, false, true, false],
    ],
    [
      "opens the card whose project has an issue",
      { work: jobs, projects: [{ name: "Site", workId: "w1", url: "not a link" }] },
      [false, true, true, false, false],
    ],
  ])("%s", (_, content, open) => {
    expect(cards(render(content))).toEqual(open);
  });
});
