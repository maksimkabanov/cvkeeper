import { describe, expect, it } from "vitest";
import en from "./en.json";
import es from "./es.json";
import fr from "./fr.json";
import pt from "./pt.json";
import ru from "./ru.json";

/** Every text of a dictionary by its path, as the placeholders it holds. */
const placeholdersOf = (value: unknown, path = ""): Record<string, string[]> =>
  typeof value === "string"
    ? { [path]: (value.match(/\{\w+\}/g) ?? []).sort() }
    : Object.assign(
        {},
        ...Object.entries(value as object).map(([key, child]) =>
          placeholdersOf(child, path ? `${path}.${key}` : key),
        ),
      );

const blanksOf = (value: unknown, path = ""): string[] =>
  typeof value === "string"
    ? value.trim()
      ? []
      : [path]
    : Object.entries(value as object).flatMap(([key, child]) =>
        blanksOf(child, path ? `${path}.${key}` : key),
      );

describe("translations", () => {
  it.each([
    ["es", es],
    ["fr", fr],
    ["pt", pt],
    ["ru", ru],
  ])("%s has the keys and placeholders of en", (_locale, dictionary) => {
    expect(placeholdersOf(dictionary)).toEqual(placeholdersOf(en));
  });

  it.each([
    ["en", en],
    ["es", es],
    ["fr", fr],
    ["pt", pt],
    ["ru", ru],
  ])("%s has no empty text", (_locale, dictionary) => {
    expect(blanksOf(dictionary)).toEqual([]);
  });
});
