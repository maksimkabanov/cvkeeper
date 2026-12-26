import { Injectable } from "@nestjs/common";
import { AuthGuard, PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-jwt";
import { serviceOrderOptions } from "./service-order";

/**
 * Audience of the short-lived token with which the auth service asks another
 * service which accounts belong to a company.
 */
export const COMPANY_MEMBERSHIPS_AUDIENCE = "company-memberships";

const STRATEGY_NAME = "company-memberships";

/** The company of one account; accounts of individuals are left out of an answer. */
export type CompanyMembership = {
  userId: string;
  /** The name of the company. */
  company: string;
  owner: boolean;
};

/** Whether an account without a company may make one once it has a plan for it. */
export type CompaniesOpen = { open: boolean };

@Injectable()
export class CompanyMembershipsStrategy extends PassportStrategy(
  Strategy,
  STRATEGY_NAME,
) {
  constructor() {
    super(serviceOrderOptions(COMPANY_MEMBERSHIPS_AUDIENCE));
  }

  /** The question is about many accounts, so `sub` names none. */
  validate() {
    return {};
  }
}

/** Lets through only the auth service's question about companies of accounts. */
@Injectable()
export class CompanyMembershipsGuard extends AuthGuard(STRATEGY_NAME) {}
