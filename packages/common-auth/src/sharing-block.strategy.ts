import { Injectable } from "@nestjs/common";
import { AuthGuard, PassportStrategy } from "@nestjs/passport";
import { Strategy } from "passport-jwt";
import { serviceOrderOptions } from "./service-order";

/**
 * Audience of the short-lived token with which the auth service tells another
 * service to stop the user in `sub` from sharing resumes, or to allow it again.
 */
export const SHARING_BLOCK_AUDIENCE = "sharing-block";

const STRATEGY_NAME = "sharing-block";

@Injectable()
export class SharingBlockStrategy extends PassportStrategy(
  Strategy,
  STRATEGY_NAME,
) {
  constructor() {
    super(serviceOrderOptions(SHARING_BLOCK_AUDIENCE));
  }

  validate(payload: { sub: string }) {
    return { userId: payload.sub };
  }
}

/** Lets through only the auth service's order about sharing. */
@Injectable()
export class SharingBlockGuard extends AuthGuard(STRATEGY_NAME) {}
