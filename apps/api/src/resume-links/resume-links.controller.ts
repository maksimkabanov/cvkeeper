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
import {
  CreateResumeLinkDto,
  LinkNameTakenDto,
  ResumeLinkDto,
  ResumeLinkPageDto,
  ResumeLinksQueryDto,
  SharedProfilesDto,
  SharedProfilesQueryDto,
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
      'Readers see the profile as it was last saved, without the hidden parts.',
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
      'The user has as many links as they may have, or is stopped from ' +
      'sharing (`code` is `SHARING_BLOCKED`)',
    type: LimitReachedDto,
  })
  create(
    @CurrentAccount() account: Account,
    @Body() dto: CreateResumeLinkDto,
  ): Promise<ResumeLinkDto> {
    return this.links.create(account, dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List links of the user, the latest change first',
    description:
      'A manager of a company gets, changes and closes those of all its profiles.',
  })
  @ApiResponse({ status: 200, type: ResumeLinkPageDto })
  @ApiResponse({ status: 400, description: 'Invalid limit or cursor' })
  findPage(
    @CurrentAccount() account: Account,
    @Query() query: ResumeLinksQueryDto,
  ): Promise<ResumeLinkPageDto> {
    return this.links.findPage(account, query);
  }

  /** A POST, as the ids of a large choice do not fit into an address. */
  @Post('of-profiles')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Which of the profiles have links',
    description:
      'For a warning before a change that readers would see at once.',
  })
  @ApiResponse({ status: 200, type: SharedProfilesDto })
  @ApiResponse({ status: 400, description: 'Invalid body' })
  ofProfiles(
    @CurrentUserId() userId: string,
    @Body() dto: SharedProfilesQueryDto,
  ): Promise<SharedProfilesDto> {
    return this.links.ofProfiles(userId, dto.profileIds);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Change who may read a resume and how it looks' })
  @ApiResponse({ status: 200, type: ResumeLinkDto })
  @ApiResponse({
    status: 400,
    description:
      'Invalid body or template, or a name with no letter or digit for an address',
  })
  @ApiResponse({
    status: 403,
    description:
      'The user is stopped from sharing (`SHARING_BLOCKED`), and a colleague made the link',
  })
  @ApiResponse({ status: 404, description: 'Link not found' })
  @ApiResponse({
    status: 409,
    description: 'Another link of the user or the company has this name',
    type: LinkNameTakenDto,
  })
  update(
    @CurrentAccount() account: Account,
    @Param('id') id: string,
    @Body() dto: UpdateResumeLinkDto,
  ): Promise<ResumeLinkDto> {
    return this.links.update(id, account, dto);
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
