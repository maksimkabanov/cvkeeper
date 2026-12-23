import { describe, expect, it } from "vitest";
import { mergePage } from "./infinite-list";

describe("mergePage", () => {
  it("appends the page after the items shown", () => {
    expect(mergePage([{ id: "c" }, { id: "b" }], [{ id: "a" }])).toEqual([
      { id: "c" },
      { id: "b" },
      { id: "a" },
    ]);
  });

  it("keeps the shown copy of an item that comes again", () => {
    const shown = { id: "b", title: "shown" };

    expect(mergePage([shown], [{ id: "b", title: "again" }, { id: "a", title: "new" }])).toEqual([
      shown,
      { id: "a", title: "new" },
    ]);
  });
});
