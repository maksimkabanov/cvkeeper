import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import type { NextFunction, Request, Response } from 'express';

const LEGACY_PATH =
  /^\/api\/orgs\/[^/?]+\/(?=(?:profile-data|resumes)(?:[/?]|$))/;

/**
 * Serves `/api/orgs/:orgId/profile-data` and `.../resumes` as
 * `/api/profile-data` and `/api/resumes`: a workplace tab opened before the
 * organizations were removed still asks for the old paths. The organization
 * in the path gives no access, as the new routes take the user from the token.
 * To be removed in the next release.
 */
export function rewriteLegacyOrgPaths(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  req.url = req.url.replace(LEGACY_PATH, '/api/');
  next();
}

/** Where such a tab gets the organization id for those paths. */
@ApiExcludeController()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/orgs')
export class LegacyOrgsController {
  @Get()
  findMine(@CurrentUserId() userId: string) {
    return [{ id: userId, name: 'Personal', type: 'PERSONAL', role: 'OWNER' }];
  }
}
