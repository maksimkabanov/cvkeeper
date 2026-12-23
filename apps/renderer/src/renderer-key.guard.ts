import { createHash, timingSafeEqual } from 'node:crypto';
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { getRendererKey } from '@repo/common-auth';
import type { Request } from 'express';

const digest = (text: string) => createHash('sha256').update(text).digest();

/** Lets in `api`, which comes with `RENDERER_KEY`, and nobody else. */
@Injectable()
export class RendererKeyGuard implements CanActivate {
  private readonly key = digest(`Bearer ${getRendererKey()}`);

  canActivate(context: ExecutionContext): boolean {
    if (this.hasKey(context)) return true;
    throw new UnauthorizedException();
  }

  hasKey(context: ExecutionContext): boolean {
    const { authorization = '' } = context
      .switchToHttp()
      .getRequest<Request>().headers;
    return timingSafeEqual(digest(authorization), this.key);
  }
}
