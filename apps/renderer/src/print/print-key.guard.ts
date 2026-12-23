import { ExecutionContext, Injectable } from '@nestjs/common';
import { CommonJwtAuthGuard } from '@repo/common-auth';
import { RendererKeyGuard } from '../renderer-key.guard';

/**
 * Lets `api` print: its queue outlives the access token of the user who
 * asked, so it comes with a key of its own.
 *
 * An access token is still taken for the `api` of the previous release, which
 * runs next to this one during a deploy. TODO: remove it in the next release.
 */
@Injectable()
export class PrintKeyGuard extends CommonJwtAuthGuard {
  private readonly rendererKey = new RendererKeyGuard();

  override canActivate(
    context: ExecutionContext,
  ): ReturnType<CommonJwtAuthGuard['canActivate']> {
    if (this.rendererKey.hasKey(context)) return true;
    return super.canActivate(context);
  }
}
