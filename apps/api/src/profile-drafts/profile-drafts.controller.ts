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
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  type Account,
  CommonJwtAuthGuard,
  CurrentAccount,
  CurrentUserId,
} from '@repo/common-auth';
import { CompaniesGuard } from '../companies/companies.guard';
import { LimitReachedDto } from '../entitlements/limit-reached';
import { PageQueryDto } from '../pagination/pagination';
import { ReviewLeaseDto, StartReviewDto } from '../reviews/review-lease';
import {
  CreateDraftDto,
  DecideDraftDto,
  DraftConflictDto,
  DraftDecidedDto,
  DraftDto,
  DraftListDto,
  SendDraftDto,
  UpdateDraftDto,
} from './profile-drafts.dto';
import { ProfileDraftsService } from './profile-drafts.service';

const NOT_FOUND = { status: 404, description: 'No such draft for the user' };
const NOT_EMPLOYEE = { status: 403, description: 'Not of a company' };
const CONFLICT = { status: 409, type: DraftConflictDto };

@ApiTags('profile-drafts')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard, CompaniesGuard)
@Controller('api/profile-drafts')
export class ProfileDraftsController {
  constructor(private readonly drafts: ProfileDraftsService) {}

  @Get()
  @ApiOperation({
    summary: 'New profiles offered to the company',
    description:
      'An employee gets their own, a manager those that wait for a decision and any they started before they managed the company.',
  })
  @ApiResponse({ status: 200, type: DraftListDto })
  list(
    @CurrentUserId() userId: string,
    @Query() query: PageQueryDto,
  ): Promise<DraftListDto> {
    return this.drafts.list(userId, query);
  }

  @Post()
  @ApiOperation({
    summary: 'Start a profile to offer the company',
    description: 'Nobody else sees it until it is sent.',
  })
  @ApiResponse({ status: 201, type: DraftDto })
  @ApiResponse({
    status: 403,
    description: 'Not an employee, or a manager, who adds profiles at once',
  })
  @ApiResponse(CONFLICT)
  create(
    @CurrentUserId() userId: string,
    @Body() dto: CreateDraftDto,
  ): Promise<DraftDto> {
    return this.drafts.create(userId, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'A draft with its document' })
  @ApiResponse({ status: 200, type: DraftDto })
  @ApiResponse(NOT_FOUND)
  find(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<DraftDto> {
    return this.drafts.find(id, userId);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Change a draft of the user',
    description: 'One that is sent stays sent, with the new text.',
  })
  @ApiResponse({ status: 200, type: DraftDto })
  @ApiResponse(NOT_EMPLOYEE)
  @ApiResponse(NOT_FOUND)
  @ApiResponse(CONFLICT)
  update(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateDraftDto,
  ): Promise<DraftDto> {
    return this.drafts.update(id, userId, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a draft of the user, sent or not' })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse(NOT_EMPLOYEE)
  @ApiResponse(NOT_FOUND)
  remove(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.drafts.remove(id, userId);
  }

  @Post(':id/send')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Offer the draft to the company',
    description: 'One that is sent already stays as it is.',
  })
  @ApiResponse({ status: 200, type: DraftDto })
  @ApiResponse(NOT_EMPLOYEE)
  @ApiResponse(NOT_FOUND)
  @ApiResponse(CONFLICT)
  send(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: SendDraftDto,
  ): Promise<DraftDto> {
    return this.drafts.send(id, userId, dto);
  }

  @Post(':id/withdraw')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Take back a draft nobody has decided on' })
  @ApiResponse({ status: 200, type: DraftDto })
  @ApiResponse(NOT_EMPLOYEE)
  @ApiResponse(NOT_FOUND)
  @ApiResponse(CONFLICT)
  withdraw(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: SendDraftDto,
  ): Promise<DraftDto> {
    return this.drafts.withdraw(id, userId, dto);
  }

  @Put(':id/review')
  @ApiOperation({
    summary: 'Keep a sent draft as it is while a manager reviews it',
    description: 'For a few minutes: ask again while it is on the screen.',
  })
  @ApiResponse({ status: 200, type: ReviewLeaseDto })
  @ApiResponse({ status: 403, description: 'Only managers review' })
  @ApiResponse(CONFLICT)
  startReview(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: StartReviewDto,
  ): Promise<ReviewLeaseDto> {
    return this.drafts.startReview(id, userId, dto);
  }

  @Delete(':id/review')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Let the employee change it again' })
  @ApiResponse({ status: 204, description: 'Let go' })
  stopReview(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.drafts.stopReview(id, userId);
  }

  @Post(':id/decision')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Make a profile of a draft, or refuse it' })
  @ApiResponse({ status: 200, type: DraftDecidedDto })
  @ApiResponse({
    status: 403,
    description: 'Not a manager, or the company has no room for a profile',
    type: LimitReachedDto,
  })
  @ApiResponse(CONFLICT)
  decide(
    @CurrentAccount() account: Account,
    @Param('id') id: string,
    @Body() dto: DecideDraftDto,
  ): Promise<DraftDecidedDto> {
    return this.drafts.decide(id, account, dto);
  }
}
