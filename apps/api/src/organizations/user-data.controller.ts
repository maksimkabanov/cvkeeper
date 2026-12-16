import { Controller, Delete, HttpCode, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { AccountDeletionGuard, CurrentUserId } from '@repo/common-auth';
import { OrganizationsService } from './organizations.service';

/**
 * Called by the auth service only. The path is outside `/api`, so the gateway
 * never routes to it, and it takes only the auth service's own token.
 */
@ApiExcludeController()
@UseGuards(AccountDeletionGuard)
@Controller('internal/user-data')
export class UserDataController {
  constructor(private readonly organizations: OrganizationsService) {}

  /** Deletes the data of the user the token names. */
  @Delete()
  @HttpCode(204)
  deleteUserData(@CurrentUserId() userId: string): Promise<void> {
    return this.organizations.deleteUserData(userId);
  }
}
