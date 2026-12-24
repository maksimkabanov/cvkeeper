import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import type { BrowserContext, Route } from 'playwright-core';
import type { RenderRequestDto } from '../render/dto/render-request.dto';
import { RenderService } from '../render/render.service';
import { Limiter } from './limiter';
import { PrintBrowser } from './print-browser';
import { PRINT_ORIGIN, pdfFileName, printRequest } from './print-requests';

/** Prints Chromium runs at once; each holds a page of its own. */
const ACTIVE_PRINTS = 2;
/** Prints that may wait for a turn before new ones are refused. */
const WAITING_PRINTS = 16;
/** Longest a print may take, from opening the page to the PDF. */
export const PRINT_TIMEOUT_MS = 20_000;
/** Closing a page takes milliseconds: a Chromium that needs longer hangs. */
const CLOSE_TIMEOUT_MS = 5_000;

/**
 * Catches the paginator's `cvkeeper:paginated` message, which it posts to
 * its parent: in a top-level page that is the page itself.
 */
const LISTEN_FOR_PAGES = `window.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'cvkeeper:paginated') {
    window.__cvkeeperPages = event.data.pages;
  }
});`;

export type PrintedResume = { pdf: Buffer; pages: number; fileName: string };

/**
 * Prints a resume to PDF: the same document as the preview, opened in
 * headless Chromium, laid out by the paginator and printed with its A4 page
 * rules, so the PDF has the pages the preview shows.
 */
@Injectable()
export class PrintService {
  private readonly limiter = new Limiter({
    active: ACTIVE_PRINTS,
    waiting: WAITING_PRINTS,
  });

  constructor(
    private readonly renderer: RenderService,
    private readonly browser: PrintBrowser,
  ) {}

  async print(request: RenderRequestDto): Promise<PrintedResume> {
    // Unknown templates fail here, before taking a turn.
    const { html, name } = this.renderer.document(request);
    const printed = await this.limiter.run(() => this.printHtml(html));
    return { ...printed, fileName: pdfFileName(name) };
  }

  /** Prints a rendered document; `timeoutMs` is for tests. */
  async printHtml(
    html: string,
    timeoutMs = PRINT_TIMEOUT_MS,
  ): Promise<{ pdf: Buffer; pages: number }> {
    // Everything that waits for Chromium is under the timeout: when it hangs,
    // it does not even open a page.
    const browser = this.browser.get();
    const context = browser.then((running) =>
      running.newContext({ viewport: { width: 1024, height: 1400 } }),
    );
    const work = context.then((opened) => printIn(opened, html, timeoutMs));
    // Closing the context below ends the work; its error is not news.
    work.catch(() => undefined);
    try {
      const printed = await within(timeoutMs, work);
      if (printed) return printed;
      const error = new ServiceUnavailableException(
        'Printing took too long, try again',
      );
      // A 503 is not reported by itself, but a print should not time out
      reportError(error, { operation: 'print' });
      throw error;
    } finally {
      const closed = context
        .then((opened) => opened.close())
        .then(
          () => true,
          () => true,
        );
      // Or it would keep this place, and soon the other one, for good
      if (!(await within(CLOSE_TIMEOUT_MS, closed))) {
        this.browser.discard(browser);
      }
    }
  }
}

/** What the promise gives, or undefined when it takes longer. */
async function within<T>(ms: number, promise: Promise<T>) {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

async function printIn(
  context: BrowserContext,
  html: string,
  timeout: number,
): Promise<{ pdf: Buffer; pages: number }> {
  const page = await context.newPage();
  await page.route('**/*', (route) => answer(route, html));
  await page.addInitScript(LISTEN_FOR_PAGES);
  await page.goto(`${PRINT_ORIGIN}/`, { timeout });
  const pages = await page.waitForFunction(
    'window.__cvkeeperPages',
    undefined,
    { timeout },
  );
  const count = Number(await pages.jsonValue());
  const pdf = await page.pdf({
    preferCSSPageSize: true,
    printBackground: true,
    // Headings and lists for screen readers; nothing of it shows on the page
    tagged: true,
  });
  return { pdf, pages: count };
}

/** Answers a request of the printed page without touching the network. */
async function answer(route: Route, html: string): Promise<void> {
  const target = printRequest(route.request().url());
  switch (target.kind) {
    case 'document':
      return route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: html,
      });
    case 'font':
      return route.fulfill({ status: 200, path: target.path });
    case 'blocked':
      return route.abort('blockedbyclient');
  }
}
