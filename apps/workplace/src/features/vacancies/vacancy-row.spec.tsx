import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import en from "../../locales/en.json";
import type { Vacancy } from "./model";
import { VacancyRow } from "./vacancy-row";

const vacancy: Vacancy = {
  id: "v1",
  title: "Backend developer",
  company: "Acme",
  createdAt: "2026-12-29T00:00:00.000Z",
  usedAt: "2026-12-29T00:00:00.000Z",
  profiles: [],
  tailorings: [],
  letters: [],
  more: false,
};

const row = (props: Partial<Parameters<typeof VacancyRow>[0]>) =>
  renderToString(
    <MantineProvider>
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <MemoryRouter>
          <VacancyRow vacancy={vacancy} onDelete={() => {}} {...props} />
        </MemoryRouter>
      </I18nProvider>
    </MantineProvider>,
  );

describe("VacancyRow", () => {
  it("leads to what was made for the vacancy", () => {
    const html = row({
      vacancy: {
        ...vacancy,
        profiles: [{ id: "p1", title: "Saved copy", project: "" }],
        tailorings: [{ profileId: "p2", profileTitle: "Waiting" }],
        letters: [{ id: "l1", profileId: "p3", profileTitle: "Written" }],
      },
    });
    for (const address of ["/profiles/p1", "/profiles/p2/tailor", "/profiles/p3/letter"]) {
      expect(html).toContain(`href="${address}"`);
    }
  });

  it("tells when not all of it is named", () => {
    expect(row({ vacancy: { ...vacancy, more: true } })).toContain(en.vacancies.more);
    expect(row({})).not.toContain(en.vacancies.more);
  });

  it("names no kind of result there is none of", () => {
    const html = row({});
    for (const label of [en.vacancies.resumes, en.vacancies.edits, en.vacancies.letters]) expect(html).not.toContain(label);
  });

  it("offers new edits and letters only where they are allowed, and deleting always", () => {
    const name = "Backend developer, Acme";
    const all = row({ onTailor: () => {}, onLetter: () => {}, onPick: () => {} });
    expect(all).toContain(`${en.vacancies.tailor}: ${name}`);
    expect(all).toContain(`${en.vacancies.letter}: ${name}`);
    expect(all).toContain(`${en.pick.open}: ${name}`);
    const none = row({});
    expect(none).not.toContain(en.pick.open);
    expect(none).not.toContain(en.vacancies.tailor);
    expect(none).not.toContain(en.vacancies.letter);
    expect(none).toContain(`${en.vacancies.delete}: ${name}`);
  });
});
