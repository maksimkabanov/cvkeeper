import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import en from "../../../locales/en.json";
import type { Tailoring } from "../model/edits";
import { Suggestions } from "./suggestions";
import { VacancyForm } from "./vacancy-form";

const render = (element: ReactElement) =>
  renderToString(
    <MantineProvider>
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <MemoryRouter>{element}</MemoryRouter>
      </I18nProvider>
    </MantineProvider>,
  );

describe("VacancyForm", () => {
  it("says why the last vacancy failed above the fields, where a phone shows it", () => {
    const html = render(
      <VacancyForm
        value={{ vacancy: "Soup", wishes: "" }}
        onChange={() => {}}
        status={{ enabled: true, limit: 3, days: 30, remaining: 3 }}
        failure={en.tailor.problems.NOT_A_VACANCY}
        sending={false}
        onSend={() => {}}
      />,
    );
    expect(html).toContain(en.tailor.problems.NOT_A_VACANCY);
    expect(html.indexOf(en.tailor.problems.NOT_A_VACANCY)).toBeLessThan(html.indexOf(en.tailor.vacancy));
  });

  it.each([
    ["within the limit", 3, 5, undefined],
    ["more than the uses left", 4, 5, "You have chosen 4, but the uses left are 3."],
    ["more than may be read today", 3, 2, "You have chosen 3, but today only 2 more can be read."],
    ["nobody", 0, 5, ""],
  ])("for many resumes, with %s chosen", (_name, count, attempts, refusal) => {
    const html = render(
      <VacancyForm
        value={{ vacancy: "Go developer", wishes: "" }}
        onChange={() => {}}
        status={{ enabled: true, limit: 5, days: 30, remaining: 3 }}
        sending={false}
        onSend={() => {}}
        many={{ field: null, count, attempts }}
      />,
    );
    expect(/<button[^>]*type="submit"[^>]*>/.exec(html)?.[0].includes('disabled=""')).toBe(refusal !== undefined);
    if (refusal) expect(html).toContain(refusal);
    else expect(html).not.toContain("You have chosen");
  });
});

const edit: Tailoring["edits"][number] = {
  kind: "REPLACE",
  path: "/basics/label",
  before: "Developer",
  text: "Go developer",
  requirementIds: [],
  evidence: ["/basics/label"],
  reason: "",
};

const suggestions = (status: "SHOWN" | "MISSING", edits: Tailoring["edits"], label: string) =>
  render(
    <Suggestions
      profileId="p1"
      content={{ basics: { label } }}
      tailoring={{
        profileUpdatedAt: "2026-12-24T00:00:00.000Z",
        vacancy: {
          title: "Developer",
          company: "Acme",
          language: "en",
          requirements: [{ id: "r1", text: "Go", kind: "MUST", status, evidence: [] }],
        },
        edits,
        notes: [],
      }}
      changed={label !== "Developer"}
      decisions={{}}
      onDecide={() => {}}
      drafts={{ 0: "My own text" }}
      onDraft={() => {}}
      answers={{}}
      worded={{}}
      wordAction={null}
      onAnswer={() => {}}
      disabled={false}
      action={null}
    />,
  );

describe("Suggestions", () => {
  it.each([
    { status: "SHOWN" as const, text: en.tailor.nothing },
    { status: "MISSING" as const, text: en.tailor.nothingFound },
  ])("without edits and with a requirement that is $status says why", ({ status, text }) => {
    expect(suggestions(status, [], "Developer")).toContain(text);
  });

  it.each([
    { name: "keeps the text being typed", label: "Developer", typing: true },
    { name: "leaves no field without buttons in an outdated edit", label: "Tester", typing: false },
  ])("$name", ({ label, typing }) => {
    const html = suggestions("SHOWN", [edit], label);
    expect(html.includes("My own text")).toBe(typing);
    expect(html.includes(en.tailor.acceptTyped)).toBe(typing);
  });
});
