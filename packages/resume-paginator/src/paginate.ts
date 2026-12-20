/**
 * How a node of the resume may be broken across pages.
 *
 * - `block`: never split; moves to the next page whole.
 * - `container`: may be split between its children.
 * - `text`: split between its lines only when it is taller than a page.
 */
export type NodeKind = "block" | "container" | "text";

/**
 * What the layout algorithm needs from the document. The browser implements
 * it over the DOM (`dom-host.ts`); tests implement it over plain numbers.
 *
 * `S` is a node of the source flow (laid out once, at page width, to be
 * measured); `D` is a copy placed on a page.
 */
export interface PaginationHost<S, D> {
  kind(node: S): NodeKind;
  children(node: S): readonly S[];
  /** Keep the node on one page whenever it fits on an empty page. */
  avoidBreak(node: S): boolean;
  /** Never leave the node last on a page: it goes with the start of the next one. */
  keepWithNext(node: S): boolean;
  /** Height of the whole node in the flow, its margins included. */
  height(node: S): number;
  /** Number of lines of a `text` node. */
  lineCount(node: S): number;
  /** Height of the first `count` lines of a `text` node, with its box. */
  linesHeight(node: S, count: number): number;

  /** Usable height of an empty page. */
  readonly pageHeight: number;
  /** Starts a new page and returns the root its content goes into. */
  newPage(): D;
  /** Appends a copy of `node` to `parent`: whole when `deep`, else only its box. */
  appendCopy(node: S, parent: D, deep: boolean): D;
  /** Appends a copy of a `text` node holding only its lines `[from, to)`. */
  appendLines(node: S, parent: D, from: number, to: number): D;
  /** Marks a copy as the continuation of a node begun on an earlier page. */
  markContinued(copy: D): void;
  remove(copy: D): void;
  /** Height taken on the current page by what was appended to it. */
  usedHeight(): number;
}

export interface PaginateOptions {
  /** Fewest lines of a split paragraph left on either page (orphans and widows). */
  minLines?: number;
  /**
   * Let the content run on to the next page like plain text: every paragraph
   * and container is split wherever the page ends, between lines, and
   * `avoidBreak`, `keepWithNext` and `minLines` are ignored. Only a `block`
   * still moves whole.
   */
  flow?: boolean;
}

/** Tolerance for sub-pixel rounding of measured heights. */
const EPSILON = 0.5;

interface OpenContainer<S, D> {
  node: S;
  /** Its copy on the current page; created when its first child lands there. */
  copy: D | null;
  /** A copy was already placed on an earlier page. */
  started: boolean;
}

/**
 * Distributes `roots` over pages and returns how many pages it took.
 *
 * Every placement is checked against the real page (`usedHeight`), so the
 * measured heights only guide decisions and never cause an overflow:
 * 1. A node that fits on the current page stays there whole.
 * 2. A `block`, or a `text` or a node with `avoidBreak` that fits on an
 *    empty page, moves to the next page whole. A node with `avoidBreak` that
 *    holds others with it (a work entry with its projects) does not: it is split
 *    between them, and only those parts move whole, so a long entry does
 *    not leave the page before it half empty.
 * 3. Otherwise a `container` is split between its children, each placed by
 *    the same rules, and a `text` between its lines.
 * A node marked `keepWithNext` moves to the next page when the start of the
 * node after it would not fit beside it.
 * With `flow`, only rules 1 and 3 hold, and a `block` still moves whole.
 */
export function paginate<S, D>(
  host: PaginationHost<S, D>,
  roots: readonly S[],
  options: PaginateOptions = {},
): number {
  const paginator = new Paginator(host, options);
  paginator.placeChildren(roots);
  return paginator.pages;
}

class Paginator<S, D> {
  pages = 0;
  private root: D;
  /** Something was placed on the current page. */
  private pageHasContent = false;
  private readonly open: OpenContainer<S, D>[] = [];
  private readonly minLines: number;
  private readonly flow: boolean;
  private readonly nestedAvoid = new Map<S, boolean>();

  constructor(
    private readonly host: PaginationHost<S, D>,
    options: PaginateOptions,
  ) {
    this.flow = options.flow ?? false;
    this.minLines = this.flow ? 1 : Math.max(1, options.minLines ?? 2);
    this.root = this.startPage();
  }

  placeChildren(children: readonly S[]): void {
    children.forEach((child, index) => {
      if (index + 1 < children.length && this.keepsWithNext(child)) {
        this.keepWithNext(child, this.startHeight(children, index + 1));
      }
      this.place(child);
    });
  }

  /** Turns the page when `nextStart` would not fit on it after `node`. */
  private keepWithNext(node: S, nextStart: number): void {
    if (
      this.pageHasContent &&
      this.host.height(node) + nextStart <= this.host.pageHeight &&
      !this.probe(
        (parent) => this.host.appendCopy(node, parent, true),
        nextStart,
      )
    ) {
      this.nextPage();
    }
  }

  /**
   * Least height `children` take from `index` on: the smallest part of that
   * child, or all of it and the start of the next one when they are kept
   * together.
   */
  private startHeight(children: readonly S[], index: number): number {
    const child = children[index];
    if (child === undefined) return 0;
    if (index + 1 < children.length && this.keepsWithNext(child)) {
      return this.host.height(child) + this.startHeight(children, index + 1);
    }
    return this.minStart(child);
  }

  /** Smallest part of `node` that can start a page. */
  private minStart(node: S): number {
    const height = this.host.height(node);
    switch (this.host.kind(node)) {
      case "block":
        return height;
      case "text":
        // Split only when taller than a page: otherwise it moves whole.
        return height <= this.host.pageHeight && !this.flow
          ? height
          : this.host.linesHeight(node, this.minLines);
      case "container": {
        if (this.keepsWhole(node)) return height;
        const children = this.host.children(node);
        if (children.length === 0) return height;
        const box =
          height -
          children.reduce((sum, child) => sum + this.host.height(child), 0);
        return Math.max(0, box) + this.startHeight(children, 0);
      }
    }
  }

  private place(node: S): void {
    const kind = this.host.kind(node);
    const fitsEmptyPage = this.host.height(node) <= this.host.pageHeight;
    const keepWhole =
      kind === "block" ||
      (kind === "text" && !this.flow) ||
      this.keepsWhole(node);

    if (this.tryAppend((parent) => this.host.appendCopy(node, parent, true))) {
      return;
    }
    if (keepWhole && fitsEmptyPage && this.pageHasContent) {
      this.nextPage();
      if (
        this.tryAppend((parent) => this.host.appendCopy(node, parent, true))
      ) {
        return;
      }
    }

    if (kind === "container") {
      this.placeContainer(node);
    } else if (kind === "text") {
      this.placeText(node);
    } else {
      // Taller than a page and cannot be split: let it overflow its own page.
      if (this.pageHasContent) this.nextPage();
      this.forceAppend((parent) => this.host.appendCopy(node, parent, true));
    }
  }

  private keepsWithNext(node: S): boolean {
    return !this.flow && this.host.keepWithNext(node);
  }

  /** A node with `avoidBreak` that fits on a page and holds no such node. */
  private keepsWhole(node: S): boolean {
    return (
      !this.flow &&
      this.host.avoidBreak(node) &&
      this.host.height(node) <= this.host.pageHeight &&
      !this.holdsAvoid(node)
    );
  }

  /** Whether a node has a descendant with `avoidBreak`. */
  private holdsAvoid(node: S): boolean {
    let holds = this.nestedAvoid.get(node);
    if (holds === undefined) {
      holds =
        this.host.kind(node) === "container" &&
        this.host
          .children(node)
          .some(
            (child) => this.host.avoidBreak(child) || this.holdsAvoid(child),
          );
      this.nestedAvoid.set(node, holds);
    }
    return holds;
  }

  private placeContainer(node: S): void {
    this.open.push({ node, copy: null, started: false });
    this.placeChildren(this.host.children(node));
    this.open.pop();
  }

  private placeText(node: S): void {
    const total = this.host.lineCount(node);
    let from = 0;
    while (from < total) {
      let to = this.fittingLines(node, from, total);
      // Orphans: do not start a paragraph with fewer lines than allowed.
      if (to - from < Math.min(this.minLines, total - from)) to = from;
      // Widows: do not leave fewer lines than allowed for the next page.
      if (to < total && total - to < this.minLines) {
        to = Math.max(from, total - this.minLines);
        if (to - from < Math.min(this.minLines, total - from)) to = from;
      }

      if (to === from) {
        if (this.pageHasContent) {
          this.nextPage();
          continue;
        }
        // Not even the allowed minimum fits on an empty page.
        to = Math.max(from + 1, this.fittingLines(node, from, total));
        this.forceAppend((parent) =>
          this.host.appendLines(node, parent, from, to),
        );
      } else {
        const start = from;
        const end = to;
        this.tryAppend((parent) =>
          start === 0 && end === total
            ? this.host.appendCopy(node, parent, true)
            : this.host.appendLines(node, parent, start, end),
        );
      }
      from = to;
      if (from < total) this.nextPage();
    }
  }

  /** Largest `to` such that lines `[from, to)` fit on the current page. */
  private fittingLines(node: S, from: number, total: number): number {
    let low = from;
    let high = total;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      const fits = this.probe((parent) =>
        this.host.appendLines(node, parent, from, middle),
      );
      if (fits) low = middle;
      else high = middle - 1;
    }
    return low;
  }

  /** Appends a copy if it fits on the current page; otherwise leaves no trace. */
  private tryAppend(append: (parent: D) => D): boolean {
    const shells = this.openShells();
    const copy = append(this.currentParent());
    if (this.fits()) {
      this.commit(shells);
      return true;
    }
    this.host.remove(copy);
    this.dropShells(shells);
    return false;
  }

  /**
   * Whether a copy would fit with `extra` height after it, leaving the page
   * as it was.
   */
  private probe(append: (parent: D) => D, extra = 0): boolean {
    const shells = this.openShells();
    const copy = append(this.currentParent());
    const fits = this.fits(extra);
    this.host.remove(copy);
    this.dropShells(shells);
    return fits;
  }

  private forceAppend(append: (parent: D) => D): void {
    const shells = this.openShells();
    append(this.currentParent());
    this.commit(shells);
  }

  private fits(extra = 0): boolean {
    return this.host.usedHeight() + extra <= this.host.pageHeight + EPSILON;
  }

  /**
   * Gives every open container a copy on the current page, outermost first,
   * and returns the ones created now.
   */
  private openShells(): OpenContainer<S, D>[] {
    const created: OpenContainer<S, D>[] = [];
    let parent = this.root;
    for (const container of this.open) {
      if (container.copy === null) {
        container.copy = this.host.appendCopy(container.node, parent, false);
        if (container.started) this.host.markContinued(container.copy);
        created.push(container);
      }
      parent = container.copy;
    }
    return created;
  }

  private dropShells(shells: OpenContainer<S, D>[]): void {
    for (const container of [...shells].reverse()) {
      if (container.copy !== null) this.host.remove(container.copy);
      container.copy = null;
    }
  }

  private commit(shells: OpenContainer<S, D>[]): void {
    for (const container of shells) container.started = true;
    this.pageHasContent = true;
  }

  private currentParent(): D {
    const innermost = this.open[this.open.length - 1];
    return innermost?.copy ?? this.root;
  }

  private nextPage(): void {
    this.root = this.startPage();
  }

  private startPage(): D {
    this.pages += 1;
    this.pageHasContent = false;
    for (const container of this.open) container.copy = null;
    return this.host.newPage();
  }
}
