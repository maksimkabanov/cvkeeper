import { Injectable } from "@nestjs/common";
import { AuthGuard, PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-jwt";
import { serviceOrderOptions } from "./service-order";

/**
 * Audience of the short-lived token with which the auth service asks another
 * service about an employee whom the owner in `sub` invites.
 */
export const COMPANY_INVITATION_AUDIENCE = "company-invitation";

const STRATEGY_NAME = "company-invitation";

@Injectable()
export class CompanyInvitationStrategy extends PassportStrategy(
  Strategy,
  STRATEGY_NAME,
) {
  constructor() {
    super(serviceOrderOptions(COMPANY_INVITATION_AUDIENCE));
  }

  validate({ sub }: { sub: string }) {
    return { userId: sub };
  }
}

/** Lets through only the auth service's question about an invited employee. */
@Injectable()
export class CompanyInvitationGuard extends AuthGuard(STRATEGY_NAME) {}
