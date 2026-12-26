import { DomHost } from "./dom-host";
import { editMarks } from "./edit-marks";
import { addFooters } from "./footer";
import { paginate } from "./paginate";

/**
 * With `data-pg-narrow`, a window narrower than this many CSS pixels shows the
 * content unpaged: an A4 page fitted to it would be too small to read.
 */
const UNPAGED_BELOW = 640;

/**
 * Runs inside a rendered resume: waits for fonts and images, lays the
 * content out on pages, fits them to the window width, and tells the
 * embedding page how many pages there are and how tall the document is:
 * `{ type: "cvkeeper:paginated", pages, height }`, for a page rendered for
 * editing with `marks`, see `editMarks`. A `.pg-footer` in the document goes
 * onto every page but the first.
 *
 * With `data-pg-narrow` on `.pg-measure` a phone gets the content as one column
 * of the window's width instead, and turning the phone may bring the pages back.
 */
async function run(): Promise<void> {
  const measure = document.querySelector<HTMLElement>(".pg-measure");
  const source = measure?.querySelector<HTMLElement>(".pg-body > *");
  if (!measure || !source) return;

  // Fonts start loading once a layout needs them, and `ready` waits only for
  // those that have started.
  measure.getBoundingClientRect();
  await document.fonts.ready;
  await Promise.all(
    Array.from(document.images, (image) =>
      image.complete ? undefined : image.decode().catch(() => undefined),
    ),
  );

  const root = document.documentElement;
  const narrow = measure.hasAttribute("data-pg-narrow");
  const pages = document.createElement("div");
  pages.className = "pg-pages";
  document.body.append(pages);

  let count = 0;
  const layOutPages = () => {
    // `data-pg-flow`: no smart breaks, the content runs on like plain text.
    const flow = measure.hasAttribute("data-pg-flow");
    const host = new DomHost(source, pages, flow);
    count = paginate(host, host.children(source), { flow });
    addFooters(pages);
    // The unpaged view is the source itself, so it stays where one may be needed
    if (!narrow) measure.remove();
  };

  let fittedWidth: number | undefined;
  const fit = () => {
    // Not `window.innerWidth`: phones widen it to fit the still unscaled page.
    const width = root.clientWidth;
    // The embedding page sets the frame's height from the message below, which
    // is a resize too: only a new width needs a new fit.
    if (width === fittedWidth) return;
    fittedWidth = width;
    if (narrow && width < UNPAGED_BELOW) {
      root.dataset.pgView = "unpaged";
      measure.style.display = "";
      report(1);
      return;
    }
    // Before the layout: it measures the source at the width of a page
    delete root.dataset.pgView;
    if (count === 0) layOutPages();
    // Hidden is not enough: as wide as a page, it would still be scrolled to
    measure.style.display = "none";
    const page = pages.querySelector<HTMLElement>(".pg-page");
    if (!page) return;
    const gap = parseFloat(
      getComputedStyle(root).getPropertyValue("--pg-gap"),
    );
    const scale = Math.min(1, (width - 2 * (gap || 0)) / page.offsetWidth);
    root.style.setProperty("--pg-scale", String(scale));
    report(count, editMarks(page, scale));
  };
  const report = (pageCount: number, marks: ReturnType<typeof editMarks> = []) => {
    window.parent.postMessage(
      {
        type: "cvkeeper:paginated",
        pages: pageCount,
        // Not `scrollHeight`, which is never less than the frame: it could only grow
        height: Math.ceil(root.getBoundingClientRect().height),
        ...(marks.length > 0 && { marks }),
      },
      "*",
    );
  };
  fit();
  window.addEventListener("resize", fit);
}

void run();
