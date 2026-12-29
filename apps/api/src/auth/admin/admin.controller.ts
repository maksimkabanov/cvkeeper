import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CommonJwtAuthGuard } from '@repo/common-auth';

import {
  FeedbackPageDto,
  FeedbackQueryDto,
  MarkFeedbackDto,
} from '../feedback/feedback.dto';
import { FeedbackService } from '../feedback/feedback.service';
import {
  AccountPlanDto,
  GivePlanDto,
  TakePlanQueryDto,
} from '../plans/account-plans.dto';
import { AccountPlansService } from '../plans/account-plans.service';
import {
  AddPlanInvitationDto,
  AdminPlanInvitationDto,
  PlanInvitationsPageDto,
} from '../plans/plan-invitations.dto';
import { PlanInvitationsService } from '../plans/plan-invitations.service';
import { WrongPlanKindDto } from '../plans/plan-kind';
import { PlanRequestsPageDto } from '../plans/plan-requests.dto';
import { PlanRequestsService } from '../plans/plan-requests.service';
import {
  BusinessRequestsPageDto,
  BusinessRequestsQueryDto,
  MarkBusinessRequestDto,
} from '../business-requests/business-requests.dto';
import { BusinessRequestsService } from '../business-requests/business-requests.service';
import { PageQueryDto } from '../../pagination/pagination';
import { SetFeaturesDto, UsersPageDto, UsersQueryDto } from './admin.dto';
import { AdminGuard } from './admin.guard';
import { AdminService } from './admin.service';
import { StepsDto, StepsQueryDto } from './steps/steps.dto';
import { StepsService } from './steps/steps.service';

/**
 * Every admin route. The tag gives them a service of their own in the API
 * client and keeps them out of the public document (`api-document.ts`).
 */
@ApiTags('admin')
@Controller('api/auth/admin')
@UseGuards(CommonJwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly plans: AccountPlansService,
    private readonly invitations: PlanInvitationsService,
    private readonly planRequests: PlanRequestsService,
    private readonly businessRequests: BusinessRequestsService,
    private readonly feedback: FeedbackService,
    private readonly steps: StepsService,
  ) {}

  @Get('steps')
  @ApiOperation({
    summary: 'How far people get, by day or week',
    description:
      'Visits of the site, then the accounts made in a period and how many of them took each step since. Only totals.',
  })
  @ApiResponse({ status: 200, type: StepsDto })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  stepsPage(@Query() { by }: StepsQueryDto): Promise<StepsDto> {
    return this.steps.table(by);
  }

  @Get('users')
  @ApiOperation({
    summary: 'Accounts for the admin, newest first, with search',
  })
  @ApiResponse({ status: 200, type: UsersPageDto })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  users(@Query() query: UsersQueryDto): Promise<UsersPageDto> {
    return this.admin.usersPage(query);
  }

  @Post('users/:id/reset-limits')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Start the limits over time of an account anew',
    description:
      'Prints and files read into a profile. Not the number of profiles, nor the limits of emails and feedback.',
  })
  @ApiResponse({ status: 204, description: 'Reset' })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  @ApiResponse({ status: 404, description: 'No such account' })
  resetLimits(@Param('id') id: string): Promise<void> {
    return this.admin.resetLimits(id);
  }

  @Put('users/:id/sharing-block')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Stop an account from sharing resumes',
    description: 'Its links open for nobody and it cannot make new ones.',
  })
  @ApiResponse({ status: 204, description: 'Blocked' })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  @ApiResponse({ status: 404, description: 'No such account' })
  blockSharing(@Param('id') id: string): Promise<void> {
    return this.admin.setSharingBlocked(id, true);
  }

  @Delete('users/:id/sharing-block')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Allow an account to share resumes again',
    description: 'The links it had open again.',
  })
  @ApiResponse({ status: 204, description: 'Allowed' })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  @ApiResponse({ status: 404, description: 'No such account' })
  allowSharing(@Param('id') id: string): Promise<void> {
    return this.admin.setSharingBlocked(id, false);
  }

  @Put('users/:id/features')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBody({ type: SetFeaturesDto })
  @ApiOperation({
    summary: 'Set which rare tools an account has',
    description: 'In place of those it had. An empty list takes all away.',
  })
  @ApiResponse({ status: 204, description: 'Set' })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  @ApiResponse({ status: 404, description: 'No such account' })
  setFeatures(
    @Param('id') id: string,
    @Body() { features }: SetFeaturesDto,
  ): Promise<void> {
    return this.admin.setFeatures(id, features);
  }

  @Put('users/:id/plan')
  @ApiBody({ type: GivePlanDto })
  @ApiOperation({
    summary: 'Give an account a plan, free of charge',
    description:
      'In place of any plan it had. Nothing is charged at its end. The owner of a company gets a plan for the company.',
  })
  @ApiResponse({ status: 200, type: [AccountPlanDto] })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  @ApiResponse({ status: 404, description: 'No such account' })
  @ApiResponse({ status: 409, type: WrongPlanKindDto })
  @ApiResponse({ status: 503, description: 'Not given; try again' })
  givePlan(
    @Param('id') id: string,
    @Body() dto: GivePlanDto,
  ): Promise<AccountPlanDto[]> {
    return this.plans.give(id, dto);
  }

  @Delete('users/:id/plan')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Take the plan of an account away',
    description:
      'It has Free then. Nothing is deleted: what is above the limits stays.',
  })
  @ApiResponse({ status: 204, description: 'Taken away' })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  @ApiResponse({ status: 404, description: 'No such account' })
  @ApiResponse({ status: 409, type: WrongPlanKindDto })
  @ApiResponse({ status: 503, description: 'Not taken; try again' })
  takePlanAway(
    @Param('id') id: string,
    @Query() { plan }: TakePlanQueryDto,
  ): Promise<void> {
    return this.plans.takeAway(id, plan);
  }

  @Get('plan-requests')
  @ApiOperation({ summary: 'Open requests for paid plans, newest first' })
  @ApiResponse({ status: 200, type: PlanRequestsPageDto })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  planRequestsPage(@Query() query: PageQueryDto): Promise<PlanRequestsPageDto> {
    return this.planRequests.page(query);
  }

  @Get('business-requests')
  @ApiOperation({ summary: 'Companies that ask for a plan, newest first' })
  @ApiResponse({ status: 200, type: BusinessRequestsPageDto })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  businessRequestsPage(
    @Query() query: BusinessRequestsQueryDto,
  ): Promise<BusinessRequestsPageDto> {
    return this.businessRequests.page(query);
  }

  @Patch('business-requests/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBody({ type: MarkBusinessRequestDto })
  @ApiOperation({ summary: 'Mark a request as answered, or as waiting again' })
  @ApiResponse({ status: 204, description: 'Marked' })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  @ApiResponse({ status: 404, description: 'No such request' })
  markBusinessRequest(
    @Param('id') id: string,
    @Body() { answered }: MarkBusinessRequestDto,
  ): Promise<void> {
    return this.businessRequests.mark(id, answered);
  }

  @Delete('business-requests/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a request, as when the person asks for it',
  })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  deleteBusinessRequest(@Param('id') id: string): Promise<void> {
    return this.businessRequests.remove(id);
  }

  @Post('plan-invitations')
  @ApiBody({ type: AddPlanInvitationDto })
  @ApiOperation({ summary: 'Make a link that gives a plan for a time' })
  @ApiResponse({ status: 201, type: AdminPlanInvitationDto })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  @ApiResponse({
    status: 409,
    description: 'A plan of a company while companies are off',
    type: WrongPlanKindDto,
  })
  addPlanInvitation(
    @Body() dto: AddPlanInvitationDto,
  ): Promise<AdminPlanInvitationDto> {
    return this.invitations.add(dto);
  }

  @Get('plan-invitations')
  @ApiOperation({ summary: 'Links that give a plan, newest first' })
  @ApiResponse({ status: 200, type: PlanInvitationsPageDto })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  planInvitationsPage(
    @Query() query: PageQueryDto,
  ): Promise<PlanInvitationsPageDto> {
    return this.invitations.page(query);
  }

  @Delete('plan-invitations/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Stop a link that gives a plan',
    description: 'Who accepted it before keeps the plan.',
  })
  @ApiResponse({ status: 204, description: 'Stopped' })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  @ApiResponse({ status: 404, description: 'No such invitation' })
  revokePlanInvitation(@Param('id') id: string): Promise<void> {
    return this.invitations.revoke(id);
  }

  @Get('feedback')
  @ApiOperation({ summary: 'What users wrote to us, newest first' })
  @ApiResponse({ status: 200, type: FeedbackPageDto })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  feedbackPage(@Query() query: FeedbackQueryDto): Promise<FeedbackPageDto> {
    return this.feedback.page(query);
  }

  @Patch('feedback/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBody({ type: MarkFeedbackDto })
  @ApiOperation({ summary: 'Mark feedback as fixed, or open it again' })
  @ApiResponse({ status: 204, description: 'Marked' })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  @ApiResponse({ status: 404, description: 'No such feedback' })
  markFeedback(
    @Param('id') id: string,
    @Body() dto: MarkFeedbackDto,
  ): Promise<void> {
    return this.feedback.mark(id, dto.fixed);
  }
}
