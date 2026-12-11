import { describe, expect, it } from "vitest";
import { splitListItems } from "./lines";

describe("splitListItems", () => {
  it("drops bullets and keeps one item per bullet", () => {
    expect(
      splitListItems("• Built an engine.\n• Redesigned borders.\r\n\n• Fixed races."),
    ).toEqual(["Built an engine.", "Redesigned borders.", "Fixed races."]);
  });

  it("joins lines that a PDF wrapped inside one item", () => {
    expect(
      splitListItems(
        "• Built a custom table virtualization engine to handle\nrowspan/colspan grids.\n• Redesigned border-rendering logic.",
      ),
    ).toEqual([
      "Built a custom table virtualization engine to handle rowspan/colspan grids.",
      "Redesigned border-rendering logic.",
    ]);
  });

  it.each([
    ["- one\n- two"],
    ["* one\n* two"],
    ["– one\n– two"],
    ["1. one\n2. two"],
    ["1) one\n2) two"],
  ])("understands the markers of %j", (text) => {
    expect(splitListItems(text)).toEqual(["one", "two"]);
  });

  it("makes every line an item when no line has a marker", () => {
    expect(splitListItems("Built an engine.\n\nFixed races.")).toEqual([
      "Built an engine.",
      "Fixed races.",
    ]);
  });

  it("keeps text before the first marker as an item", () => {
    expect(splitListItems("Intro line\n• one")).toEqual(["Intro line", "one"]);
  });

  it("leaves dashes inside the text alone", () => {
    expect(splitListItems("• From 7–10 minutes - down to 20 s")).toEqual([
      "From 7–10 minutes - down to 20 s",
    ]);
  });

  it("returns nothing for blank text", () => {
    expect(splitListItems(" \n\n ")).toEqual([]);
  });
});
