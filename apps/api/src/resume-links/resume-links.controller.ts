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
  CurrentAccount,
  CommonJwtAuthGuard,
  CurrentUserId,
} from '@repo/common-auth';
import { LimitReachedDto } from '../entitlements/limit-reached';
import { PageQueryDto } from '../pagination/pagination';
import {
  CreateResumeLinkDto,
  ResumeLinkDto,
  ResumeLinkPageDto,
  UpdateResumeLinkDto,
} from './dto/resume-link.dto';
import { ResumeLinksService } from './resume-links.service';

@ApiTags('resume-links')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/resume-links')
export class ResumeLinksController {
  constructor(private readonly links: ResumeLinksService) {}

  @Post()
  @ApiOperation({
    summary: 'Share a profile as a resume by a link',
    description:
      'Readers see a copy of the profile taken now; `POST /:id/publish` renews it.',
  })
  @ApiResponse({ status: 201, type: ResumeLinkDto })
  @ApiResponse({
    status: 400,
    description:
      'Invalid body, an unknown template, or profile data of another user',
  })
  @ApiResponse({
    status: 403,
    description:
      'The user has as many links as they may have, or an admin has stopped ' +
      'them from sharing (`code` is `SHARING_BLOCKED`)',
    type: LimitReachedDto,
  })
  create(
    @CurrentAccount() account: Account,
    @Body() dto: CreateResumeLinkDto,
  ): Promise<ResumeLinkDto> {
    return this.links.create(account, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List links of the user, the latest change first' })
  @ApiResponse({ status: 200, type: ResumeLinkPageDto })
  @ApiResponse({ status: 400, description: 'Invalid limit or cursor' })
  findPage(
    @CurrentAccount() account: Account,
    @Query() query: PageQueryDto,
  ): Promise<ResumeLinkPageDto> {
    return this.links.findPage(account, query);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Change who may read a resume and how it looks' })
  @ApiResponse({ status: 200, type: ResumeLinkDto })
  @ApiResponse({ status: 400, description: 'Invalid body or template' })
  @ApiResponse({ status: 404, description: 'Link not found' })
  update(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateResumeLinkDto,
  ): Promise<ResumeLinkDto> {
    return this.links.update(id, userId, dto);
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Show readers the profile as it is now' })
  @ApiResponse({ status: 200, type: ResumeLinkDto })
  @ApiResponse({ status: 404, description: 'Link not found' })
  publish(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<ResumeLinkDto> {
    return this.links.publish(id, userId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Close a link for good' })
  @ApiResponse({ status: 204, description: 'Closed' })
  @ApiResponse({ status: 404, description: 'Link not found' })
  remove(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.links.remove(id, userId);
  }
}
