import { Injectable } from "@nestjs/common";
import { AuthGuard, PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-jwt";
import { serviceOrderOptions } from "./service-order";

/**
 * Audience of the short-lived token with which the auth service tells another
 * service to delete the data of the user in `sub`.
 */
export const ACCOUNT_DELETION_AUDIENCE = "account-deletion";

const STRATEGY_NAME = "account-deletion";

@Injectable()
export class AccountDeletionStrategy extends PassportStrategy(
  Strategy,
  STRATEGY_NAME,
) {
  constructor() {
    super(serviceOrderOptions(ACCOUNT_DELETION_AUDIENCE));
  }

  validate(payload: { sub: string }) {
    return { userId: payload.sub };
  }
}

/** Lets through only the auth service's order to delete a user's data. */
@Injectable()
export class AccountDeletionGuard extends AuthGuard(STRATEGY_NAME) {}
