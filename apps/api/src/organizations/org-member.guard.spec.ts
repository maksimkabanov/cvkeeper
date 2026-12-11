import { ExecutionContext, NotFoundException } from '@nestjs/common';
import { OrgMemberGuard, OrgRequest } from './org-member.guard';
import { OrganizationsService } from './organizations.service';

const contextFor = (request: Partial<OrgRequest>) =>
  ({
    switchToHttp: () => ({ getRequest: () => request }),
  }) as ExecutionContext;

describe('OrgMemberGuard', () => {
  const findMembership = jest.fn();
  const guard = new OrgMemberGuard({
    findMembership,
  } as unknown as OrganizationsService);

  beforeEach(() => jest.resetAllMocks());

  it('lets a member through and stores the membership on the request', async () => {
    findMembership.mockResolvedValue({
      orgId: 'org-1',
      userId: 'user-1',
      role: 'MEMBER',
      createdAt: new Date(),
    });
    const request: Partial<OrgRequest> = {
      params: { orgId: 'org-1' },
      user: { userId: 'user-1' },
    };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);
    expect(findMembership).toHaveBeenCalledWith('org-1', 'user-1');
    expect(request.membership).toEqual({
      orgId: 'org-1',
      userId: 'user-1',
      role: 'MEMBER',
    });
  });

  it('answers 404 to a user who is not a member', async () => {
    findMembership.mockResolvedValue(null);
    const request: Partial<OrgRequest> = {
      params: { orgId: 'org-1' },
      user: { userId: 'user-2' },
    };

    await expect(guard.canActivate(contextFor(request))).rejects.toThrow(
      NotFoundException,
    );
    expect(request.membership).toBeUndefined();
  });

  it('answers 404 without a database lookup when the user is unknown', async () => {
    const request: Partial<OrgRequest> = { params: { orgId: 'org-1' } };

    await expect(guard.canActivate(contextFor(request))).rejects.toThrow(
      NotFoundException,
    );
    expect(findMembership).not.toHaveBeenCalled();
  });
});
