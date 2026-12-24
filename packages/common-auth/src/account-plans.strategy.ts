import { Injectable } from "@nestjs/common";
import { AuthGuard, PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-jwt";
import { serviceOrderOptions } from "./service-order";

/**
 * Audience of the short-lived token with which the auth service tells another
 * service the plans of the account whose `limitsId` is in `sub`.
 */
export const ACCOUNT_PLANS_AUDIENCE = "account-plans";

const STRATEGY_NAME = "account-plans";

/** A plan an account has until `endsAt` (ISO 8601); without an end when it is null. */
export type HeldPlan = { plan: string; endsAt: string | null };

/** Everything the account has, replacing what was told before in a lower `version`. */
export type AccountPlansClaims = { plans: HeldPlan[]; version: number };

export type AccountPlansOrder = AccountPlansClaims & { limitsId: string };

@Injectable()
export class AccountPlansStrategy extends PassportStrategy(
  Strategy,
  STRATEGY_NAME,
) {
  constructor() {
    super(serviceOrderOptions(ACCOUNT_PLANS_AUDIENCE));
  }

  /** `sub` may be the id of a deleted account, so it is no `userId` here. */
  validate(payload: { sub: string } & AccountPlansClaims): AccountPlansOrder {
    const { sub, plans, version } = payload;
    return { limitsId: sub, plans, version };
  }
}

/** Lets through only the auth service's order about the plans of an account. */
@Injectable()
export class AccountPlansGuard extends AuthGuard(STRATEGY_NAME) {}
