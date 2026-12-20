import { describe, expect, it } from "vitest";
import {
  paginate,
  type NodeKind,
  type PaginateOptions,
  type PaginationHost,
} from "./paginate";

/** A source node with made-up heights: no layout engine needed. */
interface Src {
  name: string;
  kind: NodeKind;
  /** Own height of a block; the box (padding) of a container or text. */
  size: number;
  children?: Src[];
  lines?: number;
  avoid?: boolean;
  keep?: boolean;
}

interface Copy {
  src: Src;
  deep: boolean;
  children: Copy[];
  lines?: [number, number];
  continued: boolean;
}

const LINE = 10;

const block = (name: string, size: number, keep = false): Src => ({
  name,
  kind: "block",
  size,
  keep,
});
const text = (name: string, lines: number): Src => ({
  name,
  kind: "text",
  size: 0,
  lines,
});
const box = (
  name: string,
  children: Src[],
  options: { avoid?: boolean; size?: number } = {},
): Src => ({
  name,
  kind: "container",
  size: options.size ?? 0,
  children,
  avoid: options.avoid,
});

function srcHeight(node: Src): number {
  if (node.kind === "block") return node.size;
  if (node.kind === "text") return node.size + (node.lines ?? 0) * LINE;
  return (
    node.size + (node.children ?? []).reduce((s, c) => s + srcHeight(c), 0)
  );
}

function copyHeight(copy: Copy): number {
  if (copy.lines) return copy.src.size + (copy.lines[1] - copy.lines[0]) * LINE;
  if (copy.deep) return srcHeight(copy.src);
  return copy.src.size + copy.children.reduce((s, c) => s + copyHeight(c), 0);
}

/** Runs the layout and describes each page as a list of what landed on it. */
function layout(
  roots: Src[],
  pageHeight: number,
  options: PaginateOptions = {},
): string[][] {
  const pages: Copy[] = [];
  const parents = new Map<Copy, Copy>();
  const host: PaginationHost<Src, Copy> = {
    pageHeight,
    kind: (node) => node.kind,
    children: (node) => node.children ?? [],
    avoidBreak: (node) => node.avoid ?? false,
    keepWithNext: (node) => node.keep ?? false,
    height: srcHeight,
    lineCount: (node) => node.lines ?? 0,
    linesHeight: (node, count) => node.size + count * LINE,
    newPage() {
      const root: Copy = {
        src: box("page", []),
        deep: false,
        children: [],
        continued: false,
      };
      pages.push(root);
      return root;
    },
    appendCopy(node, parent, deep) {
      const copy: Copy = { src: node, deep, children: [], continued: false };
      parent.children.push(copy);
      parents.set(copy, parent);
      return copy;
    },
    appendLines(node, parent, from, to) {
      const copy: Copy = {
        src: node,
        deep: false,
        children: [],
        lines: [from, to],
        continued: false,
      };
      parent.children.push(copy);
      parents.set(copy, parent);
      return copy;
    },
    markContinued(copy) {
      copy.continued = true;
    },
    remove(copy) {
      const parent = parents.get(copy)!;
      parent.children.splice(parent.children.indexOf(copy), 1);
    },
    usedHeight: () => copyHeight(pages[pages.length - 1]!),
  };

  const count = paginate(host, roots, options);
  expect(count).toBe(pages.length);

  const describe = (copy: Copy): string[] => {
    const name = copy.continued ? `${copy.src.name}*` : copy.src.name;
    if (copy.lines) return [`${name}[${copy.lines[0]}-${copy.lines[1]})`];
    if (copy.deep) return [name];
    return copy.children.flatMap((child) =>
      describe(child).map((inner) => `${name}/${inner}`),
    );
  };
  return pages.map((page) => page.children.flatMap(describe));
}

describe("paginate", () => {
  it("keeps everything on one page when it fits", () => {
    expect(layout([block("a", 40), block("b", 50)], 100)).toEqual([
      ["a", "b"],
    ]);
  });

  it("moves a work entry that fits on a page to the next page whole", () => {
    const work = box("work", [block("head", 20), text("summary", 4)], {
      avoid: true,
    });
    expect(layout([block("intro", 50), work], 100)).toEqual([
      ["intro"],
      ["work"],
    ]);
  });

  it("splits a work entry taller than a page between its projects", () => {
    const project = (name: string) =>
      box(name, [block(`${name}-title`, 10), text(`${name}-text`, 3)], {
        avoid: true,
      });
    const work = box(
      "work",
      [block("head", 20), project("p1"), project("p2"), project("p3")],
      { avoid: true },
    );
    // 20 + 3 * 40 = 140 > 100: the entry breaks, but never inside a project.
    expect(layout([work], 100)).toEqual([
      ["work/head", "work/p1", "work/p2"],
      ["work*/p3"],
    ]);
  });

  it("splits a work entry with projects instead of moving it whole", () => {
    const project = (name: string) =>
      box(name, [block(`${name}-title`, 10), text(`${name}-text`, 3)], {
        avoid: true,
      });
    const work = box(
      "work",
      [
        block("head", 20, true),
        text("summary", 2),
        project("p1"),
        project("p2"),
      ],
      { avoid: true },
    );
    // The entry (120) would fit on an empty page, but only its projects move:
    // the head and summary stay beside the intro.
    expect(layout([block("intro", 50), work], 100)).toEqual([
      ["intro", "work/head", "work/summary"],
      ["work*/p1", "work*/p2"],
    ]);
  });

  it("splits a paragraph taller than a page between its lines", () => {
    expect(layout([block("intro", 50), text("long", 12)], 100)).toEqual([
      ["intro", "long[0-5)"],
      ["long[5-12)"],
    ]);
  });

  it("goes on splitting a paragraph taller than two pages", () => {
    expect(layout([text("long", 25), block("next", 20)], 100)).toEqual([
      ["long[0-10)"],
      ["long[10-20)"],
      ["long[20-25)", "next"],
    ]);
  });

  it("moves a paragraph that fits on a page whole", () => {
    expect(layout([block("intro", 50), text("p", 8)], 100)).toEqual([
      ["intro"],
      ["p"],
    ]);
    // Exactly a page tall: it still fits on one.
    expect(layout([block("intro", 50), text("p", 10)], 100)).toEqual([
      ["intro"],
      ["p"],
    ]);
  });

  it("keeps a heading with the first lines of a paragraph taller than a page", () => {
    const section = box("section", [block("h2", 10, true), text("p", 12)]);
    // Room for the heading and one line, but a paragraph starts with two.
    expect(layout([block("intro", 80), section], 100)).toEqual([
      ["intro"],
      ["section/h2", "section/p[0-9)"],
      ["section*/p[9-12)"],
    ]);
    expect(layout([block("intro", 70), section], 100)).toEqual([
      ["intro", "section/h2", "section/p[0-2)"],
      ["section*/p[2-12)"],
    ]);
  });

  it("leaves at least two lines on either page", () => {
    // 10 lines here would leave a single widow, so 9 stay.
    expect(layout([text("p", 11)], 100)).toEqual([["p[0-9)"], ["p[9-11)"]]);
    // 1 free line: an orphan line is not allowed, the paragraph moves.
    expect(layout([block("intro", 90), text("p", 12)], 100)).toEqual([
      ["intro"],
      ["p[0-10)"],
      ["p[10-12)"],
    ]);
  });

  it("keeps a heading with the start of what follows it", () => {
    const section = box("section", [
      block("h2", 10, true),
      box("entry", [block("e-head", 30)], { avoid: true }),
    ]);
    expect(layout([block("intro", 70), section], 100)).toEqual([
      ["intro"],
      ["section/h2", "section/entry"],
    ]);
  });

  it("counts the box of the section when keeping a heading with its text", () => {
    const section = (size: number) =>
      box("section", [block("h2", 10, true), text("p", 1)], { size });
    // 70 + 10 + 10 fits without the section's box of 15, but not with it.
    expect(layout([block("intro", 70), section(15)], 100)).toEqual([
      ["intro"],
      ["section/h2", "section/p"],
    ]);
    // Exactly full with the box: the heading and its text stay.
    const full = box(
      "full",
      [block("h2", 10, true), text("p", 1), text("q", 1)],
      { size: 10 },
    );
    expect(layout([block("intro", 70), full], 100)).toEqual([
      ["intro", "full/h2", "full/p"],
      ["full*/q"],
    ]);
  });

  it("keeps a heading with a paragraph that moves whole", () => {
    const section = box("section", [block("h2", 10, true), text("p", 3)]);
    // 2 of the 3 lines would fit, but a paragraph this short is not split.
    expect(layout([block("intro", 65), section], 100)).toEqual([
      ["intro"],
      ["section/h2", "section/p"],
    ]);
  });

  it("keeps a heading with an entry whose own head moves", () => {
    const entry = box(
      "entry",
      [
        block("head", 10, true),
        block("summary", 20),
        box("project", [block("title", 30)], { avoid: true }),
      ],
      { avoid: true },
    );
    const section = box("section", [block("h2", 10, true), entry]);
    // The h2 and the head fit, the summary the head is kept with does not.
    expect(layout([block("intro", 70), section], 100)).toEqual([
      ["intro"],
      ["section/h2", "section/entry"],
    ]);
  });

  it("repeats the box of a split container on the next page", () => {
    const list = box("list", [text("li1", 4), text("li2", 4), text("li3", 4)], {
      size: 6,
    });
    expect(layout([list], 100)).toEqual([
      ["list/li1", "list/li2"],
      ["list*/li3"],
    ]);
  });

  it("does not leave an empty container box at the bottom of a page", () => {
    const card = box("card", [text("t", 2)], { size: 20 });
    expect(layout([block("intro", 85), card], 100)).toEqual([
      ["intro"],
      ["card/t"],
    ]);
  });

  it("puts a block taller than a page on a page of its own", () => {
    expect(layout([block("a", 30), block("huge", 150), block("b", 30)], 100))
      .toEqual([["a"], ["huge"], ["b"]]);
  });
});

describe("paginate with flow", () => {
  const flow = { flow: true };

  it("splits a paragraph that would fit on a page where the page ends", () => {
    expect(layout([block("intro", 50), text("p", 8)], 100, flow)).toEqual([
      ["intro", "p[0-5)"],
      ["p[5-8)"],
    ]);
  });

  it("leaves a single line on either page", () => {
    expect(layout([block("intro", 90), text("p", 3)], 100, flow)).toEqual([
      ["intro", "p[0-1)"],
      ["p[1-3)"],
    ]);
    expect(layout([block("intro", 70), text("p", 4)], 100, flow)).toEqual([
      ["intro", "p[0-3)"],
      ["p[3-4)"],
    ]);
  });

  it("splits a work entry inside its projects", () => {
    const project = box("p1", [block("p1-title", 10), text("p1-text", 4)], {
      avoid: true,
    });
    const work = box("work", [block("head", 20), project], { avoid: true });
    expect(layout([block("intro", 50), work], 100, flow)).toEqual([
      ["intro", "work/head", "work/p1/p1-title", "work/p1/p1-text[0-2)"],
      ["work*/p1*/p1-text[2-4)"],
    ]);
  });

  it("leaves a heading last on a page", () => {
    const section = box("section", [block("h2", 10, true), text("p", 3)]);
    expect(layout([block("intro", 90), section], 100, flow)).toEqual([
      ["intro", "section/h2"],
      ["section*/p"],
    ]);
  });

  it("still moves a block whole", () => {
    expect(layout([block("intro", 70), block("row", 40)], 100, flow)).toEqual([
      ["intro"],
      ["row"],
    ]);
  });
});
