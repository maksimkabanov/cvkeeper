import { I18nProvider } from "@repo/i18n";
import { PasswordHint } from "@repo/ui/components/password-hint";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import en from "../../locales/en.json";

it.each([
  ["nothing typed", "", false, ["open", "open", "open", "open"]],
  ["a part is met", "Password", false, ["met", "met", "met", "open"]],
  ["sent with a part missing", "Password", true, ["met", "met", "met", "missed"]],
  ["corrected after that", "Password482", true, ["met", "met", "met", "met"]],
])("shows what a new password still needs: %s", (_case, password, attempted, states) => {
  const html = renderToString(
    <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
      <PasswordHint password={password} attempted={attempted} />
    </I18nProvider>,
  );
  expect([...html.matchAll(/data-state="(\w+)"/g)].map(([, state]) => state)).toEqual(states);
  expect(html).toContain("At least 8 characters");
  // Heard, not only seen
  expect(html.includes(en.authCard.passwordNeeds.notMet)).toBe(states.includes("missed"));
});
