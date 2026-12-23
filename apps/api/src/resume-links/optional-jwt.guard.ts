import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { CommonJwtAuthGuard } from '@repo/common-auth';

/**
 * For a route open to anyone that also wants to know who is signed in: a
 * request without a valid access token goes on without a user.
 */
@Injectable()
export class OptionalJwtGuard extends CommonJwtAuthGuard {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      return (await super.canActivate(context)) as boolean;
    } catch (error) {
      if (error instanceof UnauthorizedException) return true;
      throw error;
    }
  }
}
