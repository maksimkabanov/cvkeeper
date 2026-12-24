import {
  Controller,
  HttpCode,
  HttpStatus,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import {
  AccountPlansGuard,
  CurrentUser,
  type AccountPlansOrder,
} from '@repo/common-auth';
import { Entitlements } from './entitlements.service';

/**
 * Called by the auth service only, which decides who has which plan. The path
 * is outside `/api`, so the gateway never routes to it, and it takes only the
 * auth service's own token, which holds the plans.
 */
@ApiExcludeController()
@UseGuards(AccountPlansGuard)
@Controller('internal/account-plans')
export class AccountPlansController {
  constructor(private readonly entitlements: Entitlements) {}

  @Put()
  @HttpCode(HttpStatus.NO_CONTENT)
  set(@CurrentUser() order: AccountPlansOrder): Promise<void> {
    return this.entitlements.setPlans(order);
  }
}
