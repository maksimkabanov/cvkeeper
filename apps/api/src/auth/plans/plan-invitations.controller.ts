import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';

import { InvitationRateLimit } from '../rate-limits';
import { AccountPlanDto } from './account-plans.dto';
import {
  InvitationRefusedDto,
  PlanInvitationDto,
} from './plan-invitations.dto';
import { PlanInvitationsService } from './plan-invitations.service';

/** For the person who got a link; the admin makes them in `AdminController`. */
@ApiTags('auth')
@Controller('api/auth/plan-invitations')
export class PlanInvitationsController {
  constructor(private readonly invitations: PlanInvitationsService) {}

  @InvitationRateLimit()
  @Get(':code')
  @ApiOperation({
    summary: 'What an invitation to a plan offers',
    description: 'For anyone with its link, signed in or not.',
  })
  @ApiResponse({ status: 200, type: PlanInvitationDto })
  @ApiResponse({ status: 404, description: 'No such invitation' })
  planInvitation(@Param('code') code: string): Promise<PlanInvitationDto> {
    return this.invitations.find(code);
  }

  @UseGuards(CommonJwtAuthGuard)
  @Post(':code/accept')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Accept an invitation to a plan',
    description:
      'Once per person. Its time is added to what the account has: no plan gets shorter or lower. A plan of a company is accepted by its owner, or by a person without a company, who may make one then.',
  })
  @ApiResponse({
    status: 200,
    type: [AccountPlanDto],
    description: 'The plans the account has now',
  })
  @ApiResponse({ status: 401, description: 'Not signed in' })
  @ApiResponse({ status: 404, description: 'No such invitation' })
  @ApiResponse({ status: 409, type: InvitationRefusedDto })
  @ApiResponse({ status: 410, description: 'The invitation is closed' })
  @ApiResponse({ status: 503, description: 'Not accepted; try again' })
  acceptPlanInvitation(
    @CurrentUserId() userId: string,
    @Param('code') code: string,
  ): Promise<AccountPlanDto[]> {
    return this.invitations.accept(userId, code);
  }
}
