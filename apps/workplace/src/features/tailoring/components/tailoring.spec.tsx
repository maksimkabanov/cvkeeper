import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import en from "../../../locales/en.json";
import type { Drafts, Requirement, Tailoring } from "../model/edits";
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

const suggestions = (status: "SHOWN" | "MISSING", edits: Tailoring["edits"], label: string, drafts: Drafts = { 0: "My own text" }, common?: Requirement["common"]) =>
  render(
    <Suggestions
      profileId="p1"
      content={{ basics: { label }, skills: [{ name: "Web" }] }}
      tailoring={{
        profileUpdatedAt: "2026-12-24T00:00:00.000Z",
        vacancy: {
          title: "Developer",
          company: "Acme",
          language: "en",
          requirements: [{ id: "r1", text: "Go", kind: "MUST", status, evidence: [], common }],
        },
        edits,
        notes: [],
      }}
      changed={label !== "Developer"}
      decisions={{}}
      onDecide={() => {}}
      drafts={drafts}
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
    { name: "offers", label: "Developer", offered: true },
    // The number of the group may be of another one by now
    { name: "does not offer after a later save", label: "Tester", offered: false },
  ])("$name to add common skills with one click", ({ label, offered }) => {
    const common = { path: "/skills/0/keywords", keywords: ["HTML5", "Git"] };
    const html = suggestions("MISSING", [], label, {}, common);
    expect(html.includes("Add to skills: HTML5, Git")).toBe(offered);
    expect(html).toContain(en.tailor.haveIt);
  });

  it.each([
    { kind: "HIDE" as const, path: "/basics/label", before: "Developer", evidence: ["/basics/label"], says: en.tailor.leaveOut },
    { kind: "ORDER" as const, path: "/basics", before: null, evidence: ["/basics/label"], says: en.tailor.putFirst },
  ])("shows what $kind is about, with nothing to type", ({ says, ...change }) => {
    const html = suggestions("SHOWN", [{ ...edit, ...change, text: "" }], "Developer", {});
    expect(html).toContain(says);
    expect(html).toContain("Developer</");
    expect(html).toContain(en.tailor.accept);
    expect(html).not.toContain(`${en.tailor.edit}</`);
  });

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
