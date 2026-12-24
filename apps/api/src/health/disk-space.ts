import { statfs } from 'node:fs/promises';
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { reportError } from '@repo/error-reporting';

const CHECK_EVERY_MS = 10 * 60 * 1000;

/**
 * From the worst. Each has a name of its own, by which Sentry tells them apart:
 * it sends an email about a new kind of error, not about a repeated one.
 */
const LEVELS = [
  { below: 10, name: 'DiskAlmostFull' },
  { below: 20, name: 'DiskSpaceLow' },
];

/**
 * Warns the owner through the error reports when little of the server's disk is
 * left. The file system of a container is on the disk of Docker, where the
 * database, the images and the logs are too. `main.ts` starts it.
 */
@Injectable()
export class DiskSpaceWatch implements OnModuleDestroy {
  private readonly logger = new Logger(DiskSpaceWatch.name);
  private timer?: NodeJS.Timeout;

  start(): void {
    this.timer ??= setInterval(() => void this.check(), CHECK_EVERY_MS);
    void this.check();
  }

  onModuleDestroy(): void {
    clearInterval(this.timer);
  }

  /** Never rejects. */
  async check(): Promise<void> {
    try {
      const { blocks, bfree, bavail } = await statfs('/');
      // As `df` counts: without what is reserved for root
      const free = (bavail / (blocks - bfree + bavail)) * 100;
      const level = LEVELS.find(({ below }) => free < below);
      if (!level) return;
      const error = new Error(`Less than ${level.below}% of the disk is free`);
      error.name = level.name;
      this.logger.warn(error.message);
      reportError(error, { operation: 'disk-space' });
    } catch (error) {
      this.logger.error('Could not look at the disk', error);
      reportError(error, { operation: 'disk-space' });
    }
  }
}
