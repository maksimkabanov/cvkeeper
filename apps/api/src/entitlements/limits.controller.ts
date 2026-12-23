import { Controller, Delete, HttpCode, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import {
  CurrentAccount,
  LimitsResetGuard,
  type Account,
} from '@repo/common-auth';
import { Entitlements } from './entitlements.service';

/**
 * Called by the auth service only, for an admin. The path is outside `/api`,
 * so the gateway never routes to it, and it takes only the auth service's own
 * token.
 */
@ApiExcludeController()
@UseGuards(LimitsResetGuard)
@Controller('internal/usage')
export class LimitsController {
  constructor(private readonly entitlements: Entitlements) {}

  /** Starts the limits over time anew for the `limitsId` the token names. */
  @Delete()
  @HttpCode(204)
  reset(@CurrentAccount() { limitsId }: Pick<Account, 'limitsId'>) {
    return this.entitlements.reset(limitsId);
  }
}
