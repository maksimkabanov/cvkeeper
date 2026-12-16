import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import type { Route } from 'playwright-core';
import type { RenderRequestDto } from '../render/dto/render-request.dto';
import { RenderService } from '../render/render.service';
import { Limiter } from './limiter';
import { PrintBrowser } from './print-browser';
import { PrintQuota } from './print-quota';
import { PRINT_ORIGIN, pdfFileName, printRequest } from './print-requests';

/** Prints Chromium runs at once; each holds a page of its own. */
const ACTIVE_PRINTS = 2;
/** Prints that may wait for a turn before new ones are refused. */
const WAITING_PRINTS = 16;
/** Prints of one user that may wait while another of theirs runs. */
const WAITING_PRINTS_PER_USER = 3;
/** PDFs one user may get within an hour. */
export const PRINTS_PER_HOUR = 30;
const HOUR_MS = 60 * 60 * 1000;
/** Longest a print may take, from opening the page to the PDF. */
export const PRINT_TIMEOUT_MS = 20_000;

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
    waitingPerUser: WAITING_PRINTS_PER_USER,
  });
  private readonly quota = new PrintQuota(PRINTS_PER_HOUR, HOUR_MS);

  constructor(
    private readonly renderer: RenderService,
    private readonly browser: PrintBrowser,
  ) {}

  async print(
    userId: string,
    request: RenderRequestDto,
  ): Promise<PrintedResume> {
    // Unknown templates fail here, before taking a turn.
    const { html, name } = this.renderer.document(request);
    const takeBack = this.quota.take(userId);
    try {
      const printed = await this.limiter.run(userId, () =>
        this.printHtml(html),
      );
      return { ...printed, fileName: pdfFileName(name) };
    } catch (error) {
      takeBack();
      throw error;
    }
  }

  /** Prints a rendered document; `timeoutMs` is for tests. */
  async printHtml(
    html: string,
    timeoutMs = PRINT_TIMEOUT_MS,
  ): Promise<{ pdf: Buffer; pages: number }> {
    const browser = await this.browser.get();
    const context = await browser.newContext({
      viewport: { width: 1024, height: 1400 },
    });
    let timer: NodeJS.Timeout | undefined;
    try {
      const page = await context.newPage();
      await page.route('**/*', (route) => answer(route, html));
      await page.addInitScript(LISTEN_FOR_PAGES);

      const work = (async () => {
        await page.goto(`${PRINT_ORIGIN}/`, { timeout: timeoutMs });
        const pages = await page.waitForFunction(
          'window.__cvkeeperPages',
          undefined,
          { timeout: timeoutMs },
        );
        const count = Number(await pages.jsonValue());
        const pdf = await page.pdf({
          preferCSSPageSize: true,
          printBackground: true,
        });
        return { pdf, pages: count };
      })();
      // Closing the context below ends the work; its error is not news.
      work.catch(() => undefined);

      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          const error = new ServiceUnavailableException(
            'Printing took too long, try again',
          );
          // A 503 is not reported by itself, but a print should not time out
          reportError(error, { operation: 'print' });
          reject(error);
        }, timeoutMs);
      });
      return await Promise.race([work, timeout]);
    } finally {
      clearTimeout(timer);
      await context.close().catch(() => undefined);
    }
  }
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
