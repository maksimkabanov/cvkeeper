import type { NodeKind, PaginationHost } from "./paginate";

/** Where a line of a text element starts, and how high it sits on screen. */
interface LineStart {
  node: Text;
  offset: number;
  top: number;
}

const BLOCK_DISPLAYS = new Set([
  "block",
  "list-item",
  "flow-root",
  "flex",
  "grid",
  "table",
]);
const FLOW_DISPLAYS = new Set(["block", "list-item", "flow-root"]);
const ATOMIC_TAGS = new Set(["IMG", "SVG", "HR", "TABLE", "CANVAS", "VIDEO"]);
const HEADINGS = new Set(["H1", "H2", "H3", "H4", "H5", "H6"]);

/**
 * Lays the source flow (rendered once at page width, hidden) out on `.pg-page`
 * elements appended to `pages`.
 *
 * Templates steer breaking with attributes:
 * - `data-pg="block|container|text"` overrides the kind guessed from the DOM;
 * - `data-pg-avoid`: keep the element on one page when it fits on one;
 * - `data-pg-keep`: keep the element with the start of the next one
 *   (headings `h1`–`h6` do this by default).
 * With `flow` (`data-pg-flow` on `.pg-measure`) these are ignored and the
 * kind comes from the DOM alone, so the content runs on like plain text.
 * Copies continuing an element from an earlier page get `data-pg-continued`;
 * a paragraph cut before its end gets `data-pg-split`.
 */
export class DomHost implements PaginationHost<HTMLElement, HTMLElement> {
  private readonly heights = new Map<HTMLElement, number>();
  private readonly lines = new Map<HTMLElement, LineStart[]>();
  private page: HTMLElement | null = null;
  private root: HTMLElement | null = null;
  private bodyHeight = 0;

  constructor(
    private readonly source: HTMLElement,
    private readonly pages: HTMLElement,
    private readonly flow = false,
  ) {}

  get pageHeight(): number {
    return this.bodyHeight;
  }

  kind(node: HTMLElement): NodeKind {
    const forced = this.flow ? undefined : node.dataset.pg;
    if (forced === "block" || forced === "container" || forced === "text") {
      return forced;
    }
    if (ATOMIC_TAGS.has(node.tagName.toUpperCase())) return "block";
    if (!FLOW_DISPLAYS.has(getComputedStyle(node).display)) return "block";

    const ownText = Array.from(node.childNodes).some(
      (child) =>
        child.nodeType === Node.TEXT_NODE && child.textContent?.trim(),
    );
    const children = this.children(node);
    if (
      !ownText &&
      children.length > 0 &&
      children.every((child) =>
        BLOCK_DISPLAYS.has(getComputedStyle(child).display),
      )
    ) {
      return "container";
    }
    return node.textContent?.trim() ? "text" : "block";
  }

  children(node: HTMLElement): readonly HTMLElement[] {
    return Array.from(node.children).filter(
      (child): child is HTMLElement =>
        child instanceof HTMLElement &&
        getComputedStyle(child).display !== "none",
    );
  }

  avoidBreak(node: HTMLElement): boolean {
    return node.hasAttribute("data-pg-avoid");
  }

  keepWithNext(node: HTMLElement): boolean {
    return (
      node.hasAttribute("data-pg-keep") ||
      HEADINGS.has(node.tagName.toUpperCase())
    );
  }

  height(node: HTMLElement): number {
    let height = this.heights.get(node);
    if (height === undefined) {
      const style = getComputedStyle(node);
      height =
        node.getBoundingClientRect().height +
        parseFloat(style.marginTop) +
        parseFloat(style.marginBottom);
      this.heights.set(node, height);
    }
    return height;
  }

  lineCount(node: HTMLElement): number {
    return Math.max(1, this.lineStarts(node).length);
  }

  linesHeight(node: HTMLElement, count: number): number {
    const starts = this.lineStarts(node);
    const next = starts[count];
    if (next === undefined) return this.height(node);
    return (
      next.top -
      node.getBoundingClientRect().top +
      parseFloat(getComputedStyle(node).marginTop)
    );
  }

  newPage(): HTMLElement {
    const page = document.createElement("div");
    page.className = "pg-page";
    const body = document.createElement("div");
    body.className = "pg-body";
    const root = this.source.cloneNode(false) as HTMLElement;
    body.append(root);
    page.append(body);
    this.pages.append(page);
    if (this.page === null) this.bodyHeight = body.clientHeight;
    this.page = page;
    this.root = root;
    return root;
  }

  appendCopy(
    node: HTMLElement,
    parent: HTMLElement,
    deep: boolean,
  ): HTMLElement {
    const copy = node.cloneNode(deep) as HTMLElement;
    parent.append(copy);
    return copy;
  }

  appendLines(
    node: HTMLElement,
    parent: HTMLElement,
    from: number,
    to: number,
  ): HTMLElement {
    const starts = this.lineStarts(node);
    const range = document.createRange();
    const start = starts[from];
    if (from === 0 || start === undefined) range.setStart(node, 0);
    else this.cutBefore(range, "start", node, start);
    const end = starts[to];
    if (end === undefined) range.setEnd(node, node.childNodes.length);
    else this.cutBefore(range, "end", node, end);

    const copy = node.cloneNode(false) as HTMLElement;
    copy.append(range.cloneContents());
    if (from > 0) copy.setAttribute("data-pg-continued", "");
    if (end !== undefined) copy.setAttribute("data-pg-split", "");
    parent.append(copy);
    return copy;
  }

  markContinued(copy: HTMLElement): void {
    copy.setAttribute("data-pg-continued", "");
  }

  remove(copy: HTMLElement): void {
    copy.remove();
  }

  usedHeight(): number {
    return this.root?.getBoundingClientRect().height ?? 0;
  }

  /**
   * Puts one edge of `range` where a line starts, without touching the
   * source. A line that starts with an inline element (a link, a bold word)
   * is cut before that element, so no empty copy of it stays behind.
   */
  private cutBefore(
    range: Range,
    edge: "start" | "end",
    root: HTMLElement,
    start: LineStart,
  ): void {
    if (start.offset > 0) {
      if (edge === "start") range.setStart(start.node, start.offset);
      else range.setEnd(start.node, start.offset);
      return;
    }
    let node: Node = start.node;
    while (
      node.parentNode !== null &&
      node.parentNode !== root &&
      node.previousSibling === null
    ) {
      node = node.parentNode;
    }
    if (edge === "start") range.setStartBefore(node);
    else range.setEndBefore(node);
  }

  /** Starts of the lines of a text element, found word by word. */
  private lineStarts(node: HTMLElement): LineStart[] {
    let starts = this.lines.get(node);
    if (starts !== undefined) return starts;
    starts = [];
    const range = document.createRange();
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let lastTop = -Infinity;
    let previousSpace = true;
    for (
      let text = walker.nextNode() as Text | null;
      text !== null;
      text = walker.nextNode() as Text | null
    ) {
      const data = text.data;
      for (let index = 0; index < data.length; index += 1) {
        const space = /\s/.test(data[index] ?? "");
        const wordStart = !space && (previousSpace || index === 0);
        previousSpace = space;
        if (!wordStart) continue;
        range.setStart(text, index);
        range.setEnd(text, index + 1);
        const rect = range.getClientRects()[0];
        if (rect === undefined) continue;
        if (rect.top - lastTop > rect.height / 2) {
          starts.push({ node: text, offset: index, top: rect.top });
          lastTop = rect.top;
        }
      }
    }
    this.lines.set(node, starts);
    return starts;
  }
}
