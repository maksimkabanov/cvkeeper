import { Injectable } from "@nestjs/common";
import { AuthGuard, PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-jwt";
import { serviceOrderOptions } from "./service-order";

/**
 * Audience of the short-lived token with which the auth service asks another
 * service how many accounts took a step in the product.
 */
export const PRODUCT_STEPS_AUDIENCE = "product-steps";

const STRATEGY_NAME = "product-steps";

@Injectable()
export class ProductStepsStrategy extends PassportStrategy(
  Strategy,
  STRATEGY_NAME,
) {
  constructor() {
    super(serviceOrderOptions(PRODUCT_STEPS_AUDIENCE));
  }

  /** The question is about many accounts, so `sub` names none. */
  validate() {
    return {};
  }
}

/** Lets through only the auth service's question about the steps. */
@Injectable()
export class ProductStepsGuard extends AuthGuard(STRATEGY_NAME) {}
