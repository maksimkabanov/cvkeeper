import { Injectable } from "@nestjs/common";
import { AuthGuard, PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-jwt";
import { serviceOrderOptions } from "./service-order";

/**
 * Audience of the short-lived token with which the auth service tells another
 * service to start the limits counted under the `limitsId` in `sub` anew.
 */
export const LIMITS_RESET_AUDIENCE = "limits-reset";

const STRATEGY_NAME = "limits-reset";

@Injectable()
export class LimitsResetStrategy extends PassportStrategy(
  Strategy,
  STRATEGY_NAME,
) {
  constructor() {
    super(serviceOrderOptions(LIMITS_RESET_AUDIENCE));
  }

  /** `sub` may be the id of a deleted account, so it is no `userId` here. */
  validate(payload: { sub: string }) {
    return { limitsId: payload.sub };
  }
}

/** Lets through only the auth service's order to reset limits. */
@Injectable()
export class LimitsResetGuard extends AuthGuard(STRATEGY_NAME) {}
