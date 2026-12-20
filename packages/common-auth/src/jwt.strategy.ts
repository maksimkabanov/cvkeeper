import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { Request } from "express";
import { getJwtPublicKey, JWT_ALGORITHM } from "./keys";

/** Claims of a verified token; `aud` is set only on tokens for one purpose. */
type AccessTokenPayload = {
  sub: string;
  email?: string;
  /** Whose limits the user spends; tokens issued before it had none. */
  limitsId?: string;
  role?: string;
  aud?: string | string[];
};

/** What `req.user` holds after `CommonJwtAuthGuard`. */
export type AuthenticatedUser = {
  userId: string;
  limitsId: string;
  email?: string;
  role?: string;
};

@Injectable()
export class CommonJwtStrategy extends PassportStrategy(Strategy, "jwt") {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => req?.cookies?.access_token,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: getJwtPublicKey(),
      // Pin the algorithm so a token signed with HS256 using the public key
      // as the HMAC secret (algorithm confusion) is rejected.
      algorithms: [JWT_ALGORITHM],
    });
  }

  validate(payload: AccessTokenPayload): AuthenticatedUser {
    // A token with an audience was issued for one purpose only (see
    // ACCOUNT_DELETION_AUDIENCE) and is not an access token.
    if (payload.aud !== undefined) throw new UnauthorizedException();
    return {
      userId: payload.sub,
      limitsId: payload.limitsId ?? payload.sub,
      email: payload.email,
      role: payload.role,
    };
  }
}
