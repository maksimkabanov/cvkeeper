# @repo/resume-paginator

Lays a rendered resume out on A4 pages in the browser. The preview and the PDF run the same code, so a page break on the
screen is a page break on paper.

![The same resume twice: a heading left alone at the end of a page, and moved to the next page with its text](../../docs/images/page-breaks.jpg)

## Why not CSS

`break-inside: avoid` takes effect when the browser prints. A preview on the screen cannot show where the pages will end, and
the template has little say in what happens to a block that is too long.

## How it works

The content is laid out once at page width to be measured, then copied onto pages in order:

1. What fits on the current page stays there.
2. A block that fits on an empty page moves to the next page whole.
3. A larger container is split between its children, and a paragraph taller than a page between its lines, with at least two
   lines on each side.
4. A heading never stays last on a page: it moves together with the start of what follows.

With `data-pg-flow` on `.pg-measure` (the `smartPageBreaks` setting turned off) only rules 1 and 3 hold, and without
their limits: every paragraph and container is split between lines wherever the page ends, the attributes below are
ignored, and only what cannot be split (an image, a flex row) moves whole. The text runs on as in a word processor.

With `data-pg-narrow` a window narrower than 640 px gets no pages: the content itself is shown as one column, since an A4 page
fitted to a phone is too small to read. The shared page of a resume uses it, the preview does not.

Measured heights only guide these choices. Each placement is checked against the real page, so nothing overflows because of
rounding or collapsed margins.

## Structure

- `paginate.ts` is the algorithm. It knows nothing of the DOM and works through the `PaginationHost` interface, so its tests
  use plain numbers.
- `dom-host.ts` implements that interface over the DOM.
- `browser.ts` is the script that `renderer` puts into each document. It waits for fonts and images, makes the pages and
  reports their number and height with `postMessage`.
- `edit-marks.ts` adds to that message where the elements with `data-edit` are, for editing a resume on its page.

Templates steer it with attributes: `data-pg-avoid`, `data-pg-keep` and `data-pg="block"`.

```bash
pnpm --filter @repo/resume-paginator test
```

The DOM side has no unit tests of its own; the tests of `renderer` print real pages with it.
