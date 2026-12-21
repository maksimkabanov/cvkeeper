import { createHash, timingSafeEqual } from 'node:crypto';
import { ExecutionContext, Injectable } from '@nestjs/common';
import { CommonJwtAuthGuard, getRendererKey } from '@repo/common-auth';
import type { Request } from 'express';

const digest = (text: string) => createHash('sha256').update(text).digest();

/**
 * Lets `api` print: its queue outlives the access token of the user who
 * asked, so it comes with a key of its own.
 *
 * An access token is still taken for the `api` of the previous release, which
 * runs next to this one during a deploy. TODO: remove it in the next release.
 */
@Injectable()
export class PrintKeyGuard extends CommonJwtAuthGuard {
  private readonly key = digest(`Bearer ${getRendererKey()}`);

  override canActivate(
    context: ExecutionContext,
  ): ReturnType<CommonJwtAuthGuard['canActivate']> {
    const { authorization = '' } = context
      .switchToHttp()
      .getRequest<Request>().headers;
    if (timingSafeEqual(digest(authorization), this.key)) return true;
    return super.canActivate(context);
  }
}
