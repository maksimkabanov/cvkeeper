import { describe, expect, it } from "vitest";
import { accessOf, type CompanyStatus } from "./use-company";

const company = { id: "1", name: "Acme" };
const anybody: CompanyStatus = { enabled: true };
const employee: CompanyStatus = { enabled: true, company };
const manager: CompanyStatus = { enabled: true, company: { ...company, role: "MANAGER" } };

describe("accessOf", () => {
  it.each([
    ["a person, before the answer too", false, undefined, { mayEdit: true, onlyReads: false }],
    ["a person", false, anybody, { mayEdit: true, onlyReads: false }],
    ["an employee before the answer", true, undefined, { mayEdit: false, onlyReads: false }],
    ["an employee", true, employee, { mayEdit: false, onlyReads: true }],
    ["an employee while companies are off", true, { enabled: false }, { mayEdit: false, onlyReads: true }],
    ["a manager", true, manager, { mayEdit: true, onlyReads: false }],
  ])("knows what %s may do", (_, ofCompany, status, access) => {
    expect(accessOf(ofCompany, status)).toEqual(access);
  });
});
