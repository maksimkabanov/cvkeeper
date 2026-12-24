import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import en from "../../locales/en.json";
import { DeleteAccountForm } from "./delete-account-form";

describe("DeleteAccountForm", () => {
  it.each(["loading", "failed"] as const)(
    "neither warns nor lets confirm while it is not known what goes with the account: %s",
    (checking) => {
      const html = renderToString(
        <MantineProvider>
          <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
            <DeleteAccountForm checking={checking} ownsCompany={false} onRetry={() => {}} onCancel={() => {}} />
          </I18nProvider>
        </MantineProvider>,
      );
      expect(html).not.toContain(en.account.delete.warning);
      expect(html).not.toContain(en.account.delete.confirm);
      expect(html.includes(en.lists.retry)).toBe(checking === "failed");
    },
  );
});
