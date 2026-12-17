import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { chromium, type Browser } from 'playwright-core';

/**
 * The one headless Chromium every print shares, launched on the first print
 * (the service starts and previews without it) and again after it crashes.
 * `CHROMIUM_PATH` points at a system Chromium (in a container image);
 * without it Playwright's own build is used (`playwright-core install
 * chromium-headless-shell`).
 */
@Injectable()
export class PrintBrowser implements OnModuleDestroy {
  private readonly logger = new Logger(PrintBrowser.name);
  private browser: Promise<Browser> | null = null;
  private closing = false;

  get(): Promise<Browser> {
    this.browser ??= this.launch();
    return this.browser;
  }

  private async launch(): Promise<Browser> {
    try {
      const browser = await chromium.launch({
        executablePath: process.env.CHROMIUM_PATH || undefined,
        // Hinting on Linux changes the widths of characters, so lines and
        // pages would break elsewhere than in the preview.
        args: ['--font-render-hinting=none'],
      });
      browser.on('disconnected', () => {
        if (this.closing) return;
        this.logger.warn('Chromium exited; the next print starts it again');
        reportError(new Error('Chromium exited'), { operation: 'print' });
        this.browser = null;
      });
      return browser;
    } catch (error) {
      this.browser = null;
      throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    this.closing = true;
    const launching = this.browser;
    this.browser = null;
    const browser = await launching?.catch(() => null);
    await browser?.close();
  }
}
