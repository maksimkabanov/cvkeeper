import { describe, expect, it } from "vitest";
import { decodeText, parseCsv } from "./csv";

const utf16 = (text: string) => new Uint8Array(new Uint16Array([0xfeff, ...[...text].map((c) => c.charCodeAt(0))]).buffer);

describe("decodeText", () => {
  it.each([
    ["UTF-8", new TextEncoder().encode("Юрий, José"), "Юрий, José"],
    ["UTF-8 with a mark", new TextEncoder().encode("\uFEFFЮрий"), "Юрий"],
    ["UTF-16", utf16("Юрий"), "Юрий"],
    // As Excel saves "CSV" on a Russian and on a Spanish Windows
    ["windows-1251", new Uint8Array([0xde, 0xf0, 0xe8, 0xe9, 0x3b]), "Юрий;"],
    ["windows-1252", new Uint8Array([0x4a, 0x6f, 0x73, 0xe9, 0x3b]), "José;"],
  ])("reads %s", (_encoding, bytes, text) => {
    expect(decodeText(bytes)).toBe(text);
  });
});

describe("parseCsv", () => {
  it.each([
    ["commas", "Name,Email\nAda,ada@a.co", [["Name", "Email"], ["Ada", "ada@a.co"]]],
    ["semicolons", "Имя;Почта\r\nЮрий;y@a.co\r\n", [["Имя", "Почта"], ["Юрий", "y@a.co"]]],
    ["tabs", "Name\tEmail\nAda\t", [["Name", "Email"], ["Ada", ""]]],
    ["a separator Excel names", "sep=;\r\nAda;a@a.co", [["Ada", "a@a.co"]]],
    ["quotes", '"Lovelace, Ada",a@a.co\n"The ""Boss""\nBob",', [["Lovelace, Ada", "a@a.co"], ['The "Boss"\nBob', ""]]],
    ["empty rows", "\nAda\n , \n;\n\nBob\n", [["Ada"], [";"], ["Bob"]]],
    ["an empty file", "", []],
  ])("splits by %s", (_what, text, rows) => {
    expect(parseCsv(text)).toEqual(rows);
  });
});
