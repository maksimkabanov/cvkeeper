import { describe, expect, it } from "vitest";
import { normalizeDate, normalizeDateInput } from "./dates";

const date = (value: string) => ({ value });

describe("normalizeDate", () => {
  it.each([
    ["2022", "2022"],
    ["2022-04", "2022-04"],
    ["2022-04-15", "2022-04-15"],
    ["2022-4-5", "2022-04-05"],
    ["2022-04-15T10:00:00Z", "2022-04-15"],
    ["2022/04", "2022-04"],
    ["2022.04.15", "2022-04-15"],
    ["04/2022", "2022-04"],
    ["4.2022", "2022-04"],
    ["04-2022", "2022-04"],
    ["15.04.2022", "2022-04-15"],
    ["15/04/2022", "2022-04-15"],
    ["04/15/2022", "2022-04-15"],
    ["05/05/2022", "2022-05-05"],
  ])("reads numeric %j", (raw, expected) => {
    expect(normalizeDate(raw)).toEqual(date(expected));
  });

  it.each([
    ["Apr 2022", "2022-04"],
    ["April 2022", "2022-04"],
    ["Apr. 2022", "2022-04"],
    ["Sept 2021", "2021-09"],
    ["April, 2022", "2022-04"],
    ["2022 Apr", "2022-04"],
    ["15 Apr 2022", "2022-04-15"],
    ["Apr 15, 2022", "2022-04-15"],
    ["апр 2022", "2022-04"],
    ["апреля 2022", "2022-04"],
    ["Май 2020", "2020-05"],
    ["мая 2020", "2020-05"],
    ["abr 2022", "2022-04"],
    ["abril de 2022", "2022-04"],
    ["févr. 2022", "2022-02"],
    ["juin 2022", "2022-06"],
    ["juil. 2022", "2022-07"],
    ["juillet 2022", "2022-07"],
    ["Août 2022", "2022-08"],
    ["déc. 2022", "2022-12"],
    ["fev 2022", "2022-02"],
    ["15 de outubro de 2022", "2022-10-15"],
    ["dez 2022", "2022-12"],
    ["Diciembre 2019", "2019-12"],
    ["  Mar   2026 ", "2026-03"],
  ])("reads month names in %j", (raw, expected) => {
    expect(normalizeDate(raw)).toEqual(date(expected));
  });

  it("keeps only the year when day and month cannot be told apart", () => {
    expect(normalizeDate("03/04/2022")).toEqual({
      value: "2022",
      partial: true,
    });
  });

  it.each([
    "",
    "Present",
    "по настоящее время",
    "soon",
    "Foo 2022",
    "2022-13",
    "2022-02-30",
    "31.02.2022",
    "13/2022",
    "999",
    "Apr",
    "Apr 22",
    "Apr May 2022",
    "3000",
  ])("gives up on %j", (raw) => {
    expect(normalizeDate(raw)).toBeNull();
  });
});

describe("normalizeDateInput", () => {
  it("rewrites a date the user typed in another format", () => {
    expect(normalizeDateInput("Apr 2022")).toBe("2022-04");
    expect(normalizeDateInput("2022-04")).toBe("2022-04");
  });

  it("keeps text it cannot read or would have to guess", () => {
    expect(normalizeDateInput("Present")).toBe("Present");
    expect(normalizeDateInput("03/04/2022")).toBe("03/04/2022");
  });
});
