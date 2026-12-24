import { OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';

const RETRY_INTERVAL_MS = 60 * 1000;

/**
 * Orders to the api that must not get lost: they are kept in a table until the
 * api confirms, and those not confirmed are sent again on start and once a
 * minute. Two auth containers may both do it, so an order is safe to repeat.
 */
export abstract class RepeatedOrders
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private timer?: NodeJS.Timeout;

  onApplicationBootstrap() {
    void this.deliverPending();
    this.timer = setInterval(
      () => void this.deliverPending(),
      RETRY_INTERVAL_MS,
    );
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  /** Never rejects: what fails stays in the table for the next run. */
  abstract deliverPending(): Promise<void>;
}
