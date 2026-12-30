import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import {
  chromium,
  type Browser,
  type BrowserContext,
  type BrowserContextOptions,
} from 'playwright-core';

/** Longest start of Chromium; it usually takes well under a second. */
const LAUNCH_TIMEOUT_MS = 15_000;
/** Longest first page of a new container, whose files of Chromium are read from the disk. */
const WARM_UP_TIMEOUT_MS = 30_000;
/** Closing a page takes milliseconds: a Chromium that needs longer hangs. */
const CLOSE_TIMEOUT_MS = 5_000;
/**
 * How long a browser that was given up stays open: it may be slow, not hung,
 * and another print may still end in it. Longer than a print may take
 * (`PRINT_TIMEOUT_MS`).
 */
const GIVEN_UP_OPEN_MS = 25_000;

/**
 * The one headless Chromium every print shares, launched when the service has
 * started (`warmUp`; it previews without it) and again by the first print after
 * it crashed or was given up. `CHROMIUM_PATH` points at a system Chromium (in a container
 * image); without it Playwright's own build is used (`playwright-core install
 * chromium-headless-shell`).
 */
@Injectable()
export class PrintBrowser implements OnApplicationShutdown {
  private readonly logger = new Logger(PrintBrowser.name);
  private browser: Promise<Browser> | null = null;
  /** Still to be closed. */
  private readonly givenUp = new Set<Promise<Browser>>();

  get(): Promise<Browser> {
    this.browser ??= this.launch();
    return this.browser;
  }

  /**
   * Starts Chromium and draws a page nobody needs. In a new container this takes
   * seconds, and the first card after a deploy has only a few. Never rejects:
   * the next print tries to start it again.
   */
  async warmUp(): Promise<void> {
    try {
      await this.use({}, WARM_UP_TIMEOUT_MS, async (context) => {
        const page = await context.newPage();
        await page.setContent('cvkeeper');
        await page.screenshot({ timeout: WARM_UP_TIMEOUT_MS });
      });
    } catch (error) {
      this.logger.warn('Chromium did not start with the service');
      reportError(error, { operation: 'warm-up' });
    }
  }

  /**
   * What `work` makes in a context of its own, or undefined when it takes
   * longer than `timeoutMs`. Everything that waits for Chromium is under the
   * timeout: when it hangs, it does not even open a page.
   */
  async use<T>(
    options: BrowserContextOptions,
    timeoutMs: number,
    work: (context: BrowserContext) => Promise<T>,
  ): Promise<T | undefined> {
    const browser = this.get();
    const context = browser.then((running) => running.newContext(options));
    const made = context.then(work);
    // Closing the context below ends the work; its error is not news.
    made.catch(() => undefined);
    try {
      return await within(timeoutMs, made);
    } finally {
      const closed = context
        .then((opened) => opened.close())
        .then(
          () => true,
          () => true,
        );
      // Or it would keep the place of its caller for good
      if (!(await within(CLOSE_TIMEOUT_MS, closed))) this.discard(browser);
    }
  }

  /**
   * Gives up a browser that no longer answers, so the next print starts
   * another one. It is closed when no print can be left in it; Playwright
   * kills it when it does not close in 30 seconds.
   */
  discard(hung: Promise<Browser>): void {
    // Another print has given it up already, or it has exited
    if (this.browser !== hung) return;
    this.browser = null;
    this.logger.error('Chromium does not answer; the next print starts anew');
    reportError(new Error('Chromium does not answer'), { operation: 'print' });
    this.givenUp.add(hung);
    setTimeout(() => void this.close(hung), GIVEN_UP_OPEN_MS).unref();
  }

  private launch(): Promise<Browser> {
    const launched = chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || undefined,
      timeout: LAUNCH_TIMEOUT_MS,
      // Hinting on Linux changes the widths of characters, so lines and
      // pages would break elsewhere than in the preview.
      args: ['--font-render-hinting=none'],
      // Playwright would close it at once on a deploy, in the middle of a
      // print: `onApplicationShutdown` closes it after the last one
      handleSIGHUP: false,
      handleSIGINT: false,
      handleSIGTERM: false,
    });
    launched.then(
      (browser) =>
        browser.on('disconnected', () => {
          // Closed on purpose
          if (this.browser !== launched) return;
          this.browser = null;
          this.logger.warn('Chromium exited; the next print starts it again');
          reportError(new Error('Chromium exited'), { operation: 'print' });
        }),
      () => {
        if (this.browser === launched) this.browser = null;
      },
    );
    return launched;
  }

  /** After the open requests have ended, unlike `onModuleDestroy`. */
  async onApplicationShutdown(): Promise<void> {
    const open = [...(this.browser ? [this.browser] : []), ...this.givenUp];
    this.browser = null;
    await Promise.all(open.map((browser) => this.close(browser)));
  }

  private async close(launched: Promise<Browser>): Promise<void> {
    this.givenUp.delete(launched);
    const browser = await launched.catch(() => null);
    await browser?.close();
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
