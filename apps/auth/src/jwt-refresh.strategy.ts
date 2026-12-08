import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard, PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
import { getJwtRefreshSecret, JWT_REFRESH_ALGORITHM } from './refresh-secret';

const extractRefreshToken = ExtractJwt.fromExtractors([
  (req: Request) =>
    (req?.cookies as Record<string, string | undefined> | undefined)
      ?.refresh_token ?? null,
  ExtractJwt.fromAuthHeaderAsBearerToken(),
]);

type RefreshPayload = { sub: string; email: string };

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor() {
    super({
      jwtFromRequest: extractRefreshToken,
      ignoreExpiration: false,
      secretOrKey: getJwtRefreshSecret(),
      algorithms: [JWT_REFRESH_ALGORITHM],
      passReqToCallback: true,
    });
  }

  validate(req: Request, payload: RefreshPayload) {
    const refreshToken = extractRefreshToken(req);
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token missing');
    }

    return { userId: payload.sub, email: payload.email, refreshToken };
  }
}

@Injectable()
export class JwtRefreshGuard extends AuthGuard('jwt-refresh') {}
