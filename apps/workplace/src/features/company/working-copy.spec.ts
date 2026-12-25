import { describe, expect, it } from "vitest";
import type { ProfileData } from "../profile-data/model/types";
import { workingCopy, type OwnRevision } from "./working-copy";

const record = { id: "p", title: "CV", content: { basics: { name: "Company" } }, updatedAt: "2026-01-01" } as unknown as ProfileData;
const own = { content: { basics: { name: "Employee" } }, updatedAt: "2026-02-02" };

describe("workingCopy", () => {
  it("goes on with the text that waits for the company, and with its version", () => {
    const revision = { ...own, status: "PENDING" } as OwnRevision;
    expect(workingCopy(record, revision).record).toEqual({ ...record, ...own });
  });

  it.each([
    ["nothing was proposed", null],
    ["it was accepted", { ...own, status: "ACCEPTED", content: null } as OwnRevision],
    ["it was refused", { ...own, status: "REJECTED" } as OwnRevision],
  ])("starts from the version of the company when %s", (_case, revision) => {
    expect(workingCopy(record, revision).record).toBe(record);
  });
});
