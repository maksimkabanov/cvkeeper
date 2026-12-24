import { Module } from '@nestjs/common';
import { ProductStepsController } from './product-steps.controller';
import { ProductStepsService } from './product-steps.service';

/** Totals for the page of the admin, asked for by `auth`. */
@Module({
  controllers: [ProductStepsController],
  providers: [ProductStepsService],
})
export class ProductStepsModule {}
