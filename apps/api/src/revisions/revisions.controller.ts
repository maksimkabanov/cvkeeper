import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { CompaniesGuard } from '../companies/companies.guard';
import {
  DecideRevisionDto,
  ProposeRevisionDto,
  RevisionAnswerDto,
} from './revisions.dto';
import { ReviewLeaseDto, StartReviewDto } from '../reviews/review-lease';
import { RevisionsService } from './revisions.service';

const CHANGED =
  'Changed since it was loaded (`VERSION_CHANGED`), or nothing waits for a decision (`NO_PENDING_REVISION`)';

@ApiTags('revisions')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard, CompaniesGuard)
@Controller('api/profile-data/:id/revision')
export class RevisionsController {
  constructor(private readonly revisions: RevisionsService) {}

  @Get()
  @ApiOperation({
    summary: 'What the employee proposes to change in a record',
    description:
      'The employee gets their last revision, managers of the company only one that waits for a decision.',
  })
  @ApiResponse({ status: 200, type: RevisionAnswerDto })
  @ApiResponse({ status: 404, description: 'Profile data not found' })
  find(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<RevisionAnswerDto> {
    return this.revisions.find(id, userId);
  }

  @Put()
  @ApiOperation({
    summary: 'Propose changes of a record shared with the user',
    description: 'The record stays as it is until a manager accepts them.',
  })
  @ApiResponse({ status: 200, type: RevisionAnswerDto })
  @ApiResponse({ status: 403, description: 'The user may only read it' })
  @ApiResponse({ status: 404, description: 'Profile data not found' })
  @ApiResponse({ status: 409, description: CHANGED })
  propose(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: ProposeRevisionDto,
  ): Promise<RevisionAnswerDto> {
    return this.revisions.propose(id, userId, dto);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Take back a revision that is not accepted' })
  @ApiResponse({ status: 204, description: 'Taken back' })
  @ApiResponse({ status: 409, description: CHANGED })
  withdraw(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.revisions.withdraw(id, userId);
  }

  @Put('review')
  @ApiOperation({
    summary: 'Keep the revision as it is while a manager reviews it',
    description: 'For a few minutes: ask again while it is on the screen.',
  })
  @ApiResponse({ status: 200, type: ReviewLeaseDto })
  @ApiResponse({ status: 403, description: 'Only managers review' })
  @ApiResponse({ status: 404, description: 'Profile data not found' })
  @ApiResponse({ status: 409, description: CHANGED })
  startReview(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: StartReviewDto,
  ): Promise<ReviewLeaseDto> {
    return this.revisions.startReview(id, userId, dto);
  }

  @Delete('review')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Let the employee change it again' })
  @ApiResponse({ status: 204, description: 'Let go' })
  stopReview(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.revisions.stopReview(id, userId);
  }

  @Post('decision')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Accept the whole revision or keep the record as it is',
  })
  @ApiResponse({ status: 204, description: 'Decided' })
  @ApiResponse({ status: 403, description: 'Only managers decide' })
  @ApiResponse({ status: 404, description: 'Profile data not found' })
  @ApiResponse({ status: 409, description: CHANGED })
  decide(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: DecideRevisionDto,
  ): Promise<void> {
    return this.revisions.decide(id, userId, dto);
  }
}
