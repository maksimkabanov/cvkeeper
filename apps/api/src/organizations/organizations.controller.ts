import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { OrganizationSummaryDto } from './dto/organization-summary.dto';
import { OrganizationsService } from './organizations.service';

@ApiTags('organizations')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/orgs')
export class OrganizationsController {
  constructor(private readonly organizations: OrganizationsService) {}

  @Get()
  @ApiOperation({
    summary:
      'List organizations of the authenticated user; creates the personal one on first call',
  })
  @ApiResponse({ status: 200, type: [OrganizationSummaryDto] })
  findMine(@CurrentUserId() userId: string): Promise<OrganizationSummaryDto[]> {
    return this.organizations.listForUser(userId);
  }
}
