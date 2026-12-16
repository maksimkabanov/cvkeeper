import { describe, expect, it } from "vitest";
import { allPages, mergePage } from "./infinite-list";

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

describe("allPages", () => {
  it("follows the cursors to the last page", async () => {
    const pages = new Map([
      [undefined, { items: [{ id: "c" }, { id: "b" }], nextCursor: "2" }],
      ["2", { items: [{ id: "b" }, { id: "a" }], nextCursor: null }],
    ]);
    const items = await allPages((cursor) => Promise.resolve(pages.get(cursor)!));
    expect(items.map(({ id }) => id)).toEqual(["c", "b", "a"]);
  });
});
