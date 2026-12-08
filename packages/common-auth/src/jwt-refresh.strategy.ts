import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { Request } from "express";
import { getJwtRefreshSecret } from "./secrets";

@Injectable()
export class CommonJwtRefreshStrategy extends PassportStrategy(
  Strategy,
  "jwt-refresh",
) {
  constructor() {
    super({
      // Достаём токен либо из Cookie, либо из Bearer Header
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => req?.cookies?.refresh_token,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: getJwtRefreshSecret(),
      passReqToCallback: true, // Включаем возможность передать Request в validate()
    });
  }

  async validate(req: Request, payload: any) {
    const refreshToken =
      req?.cookies?.refresh_token ||
      ExtractJwt.fromAuthHeaderAsBearerToken()(req);

    if (!refreshToken) {
      throw new UnauthorizedException("Refresh token missing");
    }

    return {
      userId: payload.sub,
      email: payload.email,
      refreshToken,
    };
  }
}
