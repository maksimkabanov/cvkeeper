import { describe, expect, it } from "vitest";
import { normalizeDate, normalizeDateInput } from "./dates";

const date = (value: string) => ({ kind: "date", value });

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
    ["Diciembre 2019", "2019-12"],
    ["  Mar   2026 ", "2026-03"],
  ])("reads month names in %j", (raw, expected) => {
    expect(normalizeDate(raw)).toEqual(date(expected));
  });

  it.each(["Present", "now", "по настоящее время", "Actualidad"])(
    "takes %j as an end date still to come",
    (raw) => {
      expect(normalizeDate(raw)).toEqual({ kind: "present" });
    },
  );

  it("keeps only the year when day and month cannot be told apart", () => {
    expect(normalizeDate("03/04/2022")).toEqual({
      kind: "date",
      value: "2022",
      partial: true,
    });
  });

  it.each([
    "",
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
    expect(normalizeDateInput("Apr 2022", false)).toBe("2022-04");
    expect(normalizeDateInput("2022-04", false)).toBe("2022-04");
  });

  it("clears an end date that is still to come, but not a start date", () => {
    expect(normalizeDateInput("Present", true)).toBeUndefined();
    expect(normalizeDateInput("Present", false)).toBe("Present");
  });

  it("keeps text it cannot read or would have to guess", () => {
    expect(normalizeDateInput("soon", false)).toBe("soon");
    expect(normalizeDateInput("03/04/2022", false)).toBe("03/04/2022");
  });
});
