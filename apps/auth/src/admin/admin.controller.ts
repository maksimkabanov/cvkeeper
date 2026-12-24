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
import { AccountPlanDto, GivePlanDto } from '../plans/account-plans.dto';
import { AccountPlansService } from '../plans/account-plans.service';
import { PlanRequestsPageDto } from '../plans/plan-requests.dto';
import { PlanRequestsService } from '../plans/plan-requests.service';
import { AdminPageQueryDto, UsersPageDto, UsersQueryDto } from './admin.dto';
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
    private readonly planRequests: PlanRequestsService,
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

  @Put('users/:id/plan')
  @ApiBody({ type: GivePlanDto })
  @ApiOperation({
    summary: 'Give an account a plan, free of charge',
    description: 'In place of any plan it had. Nothing is charged at its end.',
  })
  @ApiResponse({ status: 200, type: [AccountPlanDto] })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  @ApiResponse({ status: 404, description: 'No such account' })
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
  takePlanAway(@Param('id') id: string): Promise<void> {
    return this.plans.takeAway(id);
  }

  @Get('plan-requests')
  @ApiOperation({ summary: 'Requests for paid plans, newest first' })
  @ApiResponse({ status: 200, type: PlanRequestsPageDto })
  @ApiResponse({ status: 403, description: 'The account is not an admin' })
  planRequestsPage(
    @Query() query: AdminPageQueryDto,
  ): Promise<PlanRequestsPageDto> {
    return this.planRequests.page(query);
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
