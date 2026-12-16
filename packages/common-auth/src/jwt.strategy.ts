import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { Request } from "express";
import { getJwtPublicKey, JWT_ALGORITHM } from "./keys";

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

  async validate(payload: any) {
    // A token with an audience was issued for one purpose only (see
    // ACCOUNT_DELETION_AUDIENCE) and is not an access token.
    if (payload.aud !== undefined) throw new UnauthorizedException();
    return { userId: payload.sub, email: payload.email, role: payload.role };
  }
}
