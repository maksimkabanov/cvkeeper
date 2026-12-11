import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Request } from 'express';
import { OrganizationsService } from './organizations.service';

export type OrgMembership = {
  orgId: string;
  userId: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
};

export type OrgRequest = Request & {
  user?: { userId?: string };
  membership?: OrgMembership;
};

/**
 * Lets a request through only if the authenticated user is a member of the
 * organization in the `:orgId` route parameter, and stores the membership
 * on the request for `@CurrentOrgId()`.
 *
 * Must run after `CommonJwtAuthGuard`. A non-member gets 404, not 403, so
 * the response does not reveal whether the organization exists.
 */
@Injectable()
export class OrgMemberGuard implements CanActivate {
  constructor(private readonly organizations: OrganizationsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<OrgRequest>();
    const orgId = request.params.orgId;
    const userId = request.user?.userId;

    const membership =
      typeof orgId === 'string' && userId
        ? await this.organizations.findMembership(orgId, userId)
        : null;
    if (!membership) {
      throw new NotFoundException('Organization not found');
    }

    request.membership = {
      orgId: membership.orgId,
      userId: membership.userId,
      role: membership.role,
    };
    return true;
  }
}
