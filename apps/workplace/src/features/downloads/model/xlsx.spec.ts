// @vitest-environment happy-dom
import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { type SheetCell, xlsx } from "./xlsx";

const parse = (text: string) => new DOMParser().parseFromString(text, "text/xml");
const open = async (blob: Blob) => {
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  return (name: string) => strFromU8(files[name]!);
};
/** The sheet with this row under its heading. */
const sheetWith = async (...cells: SheetCell[]) =>
  (await open(xlsx([{ name: "One", rows: [cells.map(() => "Head"), cells], widths: [10] }])))("xl/worksheets/sheet1.xml");

describe("xlsx", () => {
  it.each(['=HYPERLINK("http://x","y")', "+1+1", "-2", "@SUM(A1)", "\t=1", "=cmd|' /C calc'!A0"])(
    "keeps %j a text and no formula",
    async (text) => {
      const sheet = await sheetWith(text);
      expect(sheet).not.toMatch(/<f[ >]/);
      const cell = parse(sheet).querySelector('c[r="A2"]')!;
      expect(cell.getAttribute("t")).toBe("inlineStr");
      expect(cell.textContent).toBe(text);
      // Its style keeps it one when the cell is edited
      const styles = parse((await open(xlsx([])))("xl/styles.xml"));
      const style = styles.querySelectorAll("cellXfs > xf")[Number(cell.getAttribute("s"))]!;
      expect([style.getAttribute("numFmtId"), style.getAttribute("quotePrefix")]).toEqual(["49", "1"]);
    },
  );

  it("does not let a text out of its cell, nor break the file", async () => {
    const sheet = await sheetWith('</t></is></c><c r="B2"><f>1+1</f></c>', "a\u0000\u000bb\ud800 & _x0041_");
    const [first, second] = [...parse(sheet).querySelectorAll('row[r="2"] > c')];
    expect(first!.textContent).toBe('</t></is></c><c r="B2"><f>1+1</f></c>');
    // Excel reads "_x005F_" as "_"
    expect(second!.textContent).toBe("ab\ufffd & _x005F_x0041_");
  });

  it("writes numbers as numbers, and leaves empty cells out", async () => {
    const row = parse(await sheetWith("a", undefined, 2.5)).querySelector('row[r="2"]')!;
    expect([...row.children].map((cell) => [cell.getAttribute("r"), cell.getAttribute("t"), cell.textContent])).toEqual([
      ["A2", "inlineStr", "a"],
      ["C2", null, "2.5"],
    ]);
  });

  it("names the columns after Z", async () => {
    const sheet = await sheetWith(...Array.from({ length: 28 }, () => 1));
    expect([...parse(sheet).querySelectorAll('row[r="2"] > c')].slice(25).map((cell) => cell.getAttribute("r"))).toEqual([
      "Z2",
      "AA2",
      "AB2",
    ]);
  });
});
