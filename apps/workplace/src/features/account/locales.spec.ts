import { describe, expect, it } from "vitest";
import en from "../../locales/en.json";
import es from "../../locales/es.json";
import ru from "../../locales/ru.json";

describe("account translations", () => {
  it.each([
    ["ru", ru],
    ["es", es],
  ])("%s has the same account keys as en", (_locale, dictionary) => {
    expect(Object.keys(dictionary.account)).toEqual(Object.keys(en.account));
    expect(Object.keys(dictionary.account.email)).toEqual(
      Object.keys(en.account.email),
    );
    expect(Object.keys(dictionary.account.delete)).toEqual(
      Object.keys(en.account.delete),
    );
  });
});
