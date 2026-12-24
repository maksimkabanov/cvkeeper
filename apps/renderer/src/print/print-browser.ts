import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { chromium, type Browser } from 'playwright-core';

/** Longest start of Chromium; it usually takes well under a second. */
const LAUNCH_TIMEOUT_MS = 15_000;
/**
 * How long a browser that was given up stays open: it may be slow, not hung,
 * and another print may still end in it. Longer than a print may take
 * (`PRINT_TIMEOUT_MS`).
 */
const GIVEN_UP_OPEN_MS = 25_000;

/**
 * The one headless Chromium every print shares, launched on the first print
 * (the service starts and previews without it) and again after it crashed or
 * was given up. `CHROMIUM_PATH` points at a system Chromium (in a container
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
