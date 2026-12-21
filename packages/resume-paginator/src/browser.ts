import { DomHost } from "./dom-host";
import { editMarks } from "./edit-marks";
import { paginate } from "./paginate";

/**
 * Runs inside a rendered resume: waits for fonts and images, lays the
 * content out on pages, fits them to the window width, and tells the
 * embedding page how many pages there are and how tall the document is:
 * `{ type: "cvkeeper:paginated", pages, height }`, for a page rendered for
 * editing with `marks`, see `editMarks`.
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

  const pages = document.createElement("div");
  pages.className = "pg-pages";
  document.body.append(pages);

  // `data-pg-flow`: no smart breaks, the content runs on like plain text.
  const flow = measure.hasAttribute("data-pg-flow");
  const host = new DomHost(source, pages, flow);
  const count = paginate(host, host.children(source), { flow });
  measure.remove();

  let fittedWidth: number | undefined;
  const fit = () => {
    // Not `window.innerWidth`: phones widen it to fit the still unscaled page.
    const width = document.documentElement.clientWidth;
    // The embedding page sets the frame's height from the message below, which
    // is a resize too: only a new width needs a new fit.
    if (width === fittedWidth) return;
    fittedWidth = width;
    const page = pages.querySelector<HTMLElement>(".pg-page");
    if (!page) return;
    const gap = parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--pg-gap"),
    );
    const scale = Math.min(1, (width - 2 * (gap || 0)) / page.offsetWidth);
    document.documentElement.style.setProperty("--pg-scale", String(scale));
    const marks = editMarks(page, scale);
    window.parent.postMessage(
      {
        type: "cvkeeper:paginated",
        pages: count,
        // Not `scrollHeight`, which is never less than the frame: it could only grow
        height: Math.ceil(document.documentElement.getBoundingClientRect().height),
        ...(marks.length > 0 && { marks }),
      },
      "*",
    );
  };
  fit();
  window.addEventListener("resize", fit);
}

void run();
