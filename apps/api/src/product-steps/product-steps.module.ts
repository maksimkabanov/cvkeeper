import { Module } from '@nestjs/common';
import { ProductStepsService } from './product-steps.service';

/** Totals for the page of the admin, asked for by `src/auth`. */
@Module({
  providers: [ProductStepsService],
  exports: [ProductStepsService],
})
export class ProductStepsModule {}
