import { Injectable } from "@nestjs/common";
import { AuthGuard, PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-jwt";
import { serviceOrderOptions } from "./service-order";

/**
 * Audience of the short-lived token with which the auth service tells another
 * service that the account in `sub` belongs to an employee of a company, or that
 * the company stopped it.
 */
export const COMPANY_ACCOUNT_AUDIENCE = "company-account";

const STRATEGY_NAME = "company-account";

/** Whose account it is. */
export type CompanyAccountClaims = {
  organizationId: string;
  employeeId: string;
};

export type CompanyAccountOrder = CompanyAccountClaims & { userId: string };

@Injectable()
export class CompanyAccountStrategy extends PassportStrategy(
  Strategy,
  STRATEGY_NAME,
) {
  constructor() {
    super(serviceOrderOptions(COMPANY_ACCOUNT_AUDIENCE));
  }

  validate(
    payload: { sub: string } & CompanyAccountClaims,
  ): CompanyAccountOrder {
    const { sub, organizationId, employeeId } = payload;
    return { userId: sub, organizationId, employeeId };
  }
}

/** Lets through only the auth service's order about an account of a company. */
@Injectable()
export class CompanyAccountGuard extends AuthGuard(STRATEGY_NAME) {}
