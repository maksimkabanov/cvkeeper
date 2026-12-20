import {
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import type { Response } from "express";

import type { AuthenticatedUser } from "./jwt.strategy";
import { UserRateLimiter } from "./user-rate-limit";

/** One counter for the whole process, however many guard instances Nest makes. */
const userRateLimiter = new UserRateLimiter();

/**
 * Lets through a request with a valid access token, and at most
 * `USER_REQUESTS_PER_WINDOW` of them per user, so a signed-in client cannot
 * flood a service with requests that each reach the database.
 */
@Injectable()
export class CommonJwtAuthGuard extends AuthGuard("jwt") {
  override handleRequest<TUser = AuthenticatedUser>(
    err: unknown,
    user: TUser | false,
    info: unknown,
    context: ExecutionContext,
    status?: unknown,
  ): TUser {
    const authenticated = super.handleRequest<TUser>(
      err,
      user,
      info,
      context,
      status,
    );
    const { userId } = authenticated as AuthenticatedUser;
    const retryAfter = userRateLimiter.take(userId);
    if (retryAfter > 0) {
      context
        .switchToHttp()
        .getResponse<Response>()
        .setHeader("Retry-After", String(retryAfter));
      throw new HttpException(
        "Too many requests; try again in a minute",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return authenticated;
  }
}
