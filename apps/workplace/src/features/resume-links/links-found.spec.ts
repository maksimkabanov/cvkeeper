import { describe, expect, it } from "vitest";
import { linksFound } from "./links-found";

const links = [
  { profileDataTitle: "Backend for a bank", employeeName: "Ada Lovelace" },
  { profileDataTitle: "Architect", employeeName: null },
];

describe("linksFound", () => {
  it.each([
    ["  ", ["Backend for a bank", "Architect"]],
    ["ARCH", ["Architect"]],
    ["lovelace bank", ["Backend for a bank"]],
    ["ada architect", []],
    // What stands for no employee is not a text to find
    ["null", []],
  ])("finds by %j the links of %j", (query, titles) => {
    expect(linksFound(links, query).map(({ profileDataTitle }) => profileDataTitle)).toEqual(titles);
  });
});
