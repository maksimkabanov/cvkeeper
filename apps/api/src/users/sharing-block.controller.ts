import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { CurrentUserId, SharingBlockGuard } from '@repo/common-auth';
import { UsersService } from './users.service';

/**
 * Called by the auth service only, for an admin. The path is outside `/api`,
 * so the gateway never routes to it, and it takes only the auth service's own
 * token, which names the user.
 */
@ApiExcludeController()
@UseGuards(SharingBlockGuard)
@Controller('internal/sharing-block')
export class SharingBlockController {
  constructor(private readonly users: UsersService) {}

  /** Closes the user's links to readers and refuses new ones. */
  @Put()
  @HttpCode(HttpStatus.NO_CONTENT)
  block(@CurrentUserId() userId: string): Promise<void> {
    return this.users.setSharingBlocked(userId, true);
  }

  /** Opens the same links again. */
  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  unblock(@CurrentUserId() userId: string): Promise<void> {
    return this.users.setSharingBlocked(userId, false);
  }
}
