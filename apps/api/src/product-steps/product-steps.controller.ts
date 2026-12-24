import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { ProductStepsGuard } from '@repo/common-auth';
import {
  AccountsQueryDto,
  SiteCountsQueryDto,
  StepsOfGroupDto,
} from './product-steps.dto';
import { ProductStepsService } from './product-steps.service';

/**
 * Called by the auth service only, for an admin. The path is outside `/api`,
 * so the gateway never routes to it, and it takes only the auth service's own
 * token. Answers with totals alone.
 */
@ApiExcludeController()
@UseGuards(ProductStepsGuard)
@Controller('internal/product-steps')
export class ProductStepsController {
  constructor(private readonly steps: ProductStepsService) {}

  @Post('site-counts')
  @HttpCode(HttpStatus.OK)
  siteCounts(@Body() { from }: SiteCountsQueryDto) {
    return this.steps.siteCounts(from);
  }

  @Post('accounts')
  @HttpCode(HttpStatus.OK)
  accounts(@Body() { accounts }: AccountsQueryDto): Promise<StepsOfGroupDto[]> {
    return this.steps.ofAccounts(accounts);
  }
}
