import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { AuthContext, type AuthContextValue } from "../../components/auth-guard";
import en from "../../locales/en.json";
import { CompanyContext, type CompanyContextValue } from "../company/use-company";
import type { ProfileDataSummary } from "../profile-data/model/types";
import { LinksContext, type ResumeLinksContext } from "../resume-links/links-context";
import { ProfileCard } from "./profile-card";

const profile = { id: "p1", title: "Frontend", updatedAt: "2026-12-29T00:00:00.000Z" } as ProfileDataSummary;
const account = { features: [] as string[] } as AuthContextValue;
const company = {} as CompanyContextValue;
const links: ResumeLinksContext = { share: () => {}, sharing: false };

const card = (props: Partial<Parameters<typeof ProfileCard>[0]>) =>
  renderToString(
    <MantineProvider>
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <MemoryRouter>
          <AuthContext.Provider value={account}>
            <CompanyContext.Provider value={company}>
              <LinksContext.Provider value={links}>
                <ProfileCard profile={profile} onOpen={() => {}} onPrint={() => {}} {...props} />
              </LinksContext.Provider>
            </CompanyContext.Provider>
          </AuthContext.Provider>
        </MemoryRouter>
      </I18nProvider>
    </MantineProvider>,
  );

describe("ProfileCard", () => {
  it.each([true, false])("marks a profile that has links: %s", (isShared) => {
    expect(card({ profile: { ...profile, isShared } }).includes(`aria-label="${en.share.mark}"`)).toBe(isShared);
  });

  it.each([true, false])("leads to edits that are ready: %s", (editsReady) => {
    const text = card({ profile: { ...profile, editsReady }, onTailor: () => {} });
    expect(text.includes(en.waitingResults.mark)).toBe(editsReady);
  });

  const pdf = { onDownload: () => {}, loading: false, disabled: false };
  it.each([
    ["to who has the editor", { pdf }, en.resumeEditor.downloadPdf],
    ["to an employee who proposes changes", { onPropose: () => {} }, en.print.open],
  ])("offers tailoring beside the PDF %s, only where it is on", (_name, props, beside) => {
    const button = `aria-label="${en.tailor.title}"`;
    const on = card({ ...props, onTailor: () => {} });
    expect(on).toContain(button);
    expect(on).toContain(beside);
    const off = card(props);
    expect(off).not.toContain(button);
    expect(off).toContain(beside);
  });
});
