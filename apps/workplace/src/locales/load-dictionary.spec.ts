import { readFileSync } from "node:fs";
import { locales } from "@repo/i18n";
import { describe, expect, it } from "vitest";
import { loadDictionary } from "./load-dictionary";
import startFailed from "./start-failed.json";

describe("loadDictionary", () => {
  it.each(locales)("%s loads its own texts", async (locale) => {
    const file = readFileSync(new URL(`./${locale}.json`, import.meta.url), "utf8");
    expect(await loadDictionary(locale)).toEqual(JSON.parse(file));
  });
});

describe("the texts for a dictionary that did not load", () => {
  it.each(locales)("%s has all of them", (locale) => {
    expect(startFailed[locale]).toEqual({
      title: expect.stringMatching(/\S/),
      text: expect.stringMatching(/\S/),
      retry: expect.stringMatching(/\S/),
    });
  });
});
