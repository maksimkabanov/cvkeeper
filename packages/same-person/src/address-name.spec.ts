import { describe, expect, it } from "vitest";
import { ADDRESS_NAME_MAX_LENGTH, addressName } from "./address-name";

describe("addressName", () => {
  it.each([
    ["Максим Кабанов", "maksim-kabanov"],
    ["Юрий Щёлоков", "yuriy-shchelokov"],
    // The same letters, each written as a letter and a mark
    ["Юрий Щёлоков".normalize("NFD"), "yuriy-shchelokov"],
    ["José Ñúñez  O'Neill", "jose-nunez-oneill"],
    ["Łukasz Strauß", "lukasz-strauss"],
    [" --Backend / 2027!-- ", "backend-2027"],
    ["Қанат Әлиев", "qanat-aliev"],
    ["Јован Ђорђевић", "jovan-djordjevic"],
    ["Γιώργος", "giorgos"],
    ["李小龙", ""],
    ["../../api", "api"],
  ])("writes %s as %s", (text, name) => {
    expect(addressName(text)).toBe(name);
  });

  it("cuts a long text without a hyphen at the end", () => {
    const name = addressName(`${"a".repeat(ADDRESS_NAME_MAX_LENGTH - 1)} b`);
    expect(name).toBe("a".repeat(ADDRESS_NAME_MAX_LENGTH - 1));
  });
});
