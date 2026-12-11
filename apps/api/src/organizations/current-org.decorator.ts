import {
  createParamDecorator,
  ExecutionContext,
  InternalServerErrorException,
} from '@nestjs/common';
import type { OrgRequest } from './org-member.guard';

/**
 * The organization of the current request, as checked by `OrgMemberGuard`.
 * Use it instead of reading `:orgId` directly, so a handler can never act on
 * an organization the user does not belong to.
 */
export const CurrentOrgId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const membership = ctx.switchToHttp().getRequest<OrgRequest>().membership;
    if (!membership) {
      throw new InternalServerErrorException(
        '@CurrentOrgId() used on a route without OrgMemberGuard',
      );
    }
    return membership.orgId;
  },
);
