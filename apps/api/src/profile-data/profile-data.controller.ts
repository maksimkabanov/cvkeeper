import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  HttpCode,
  HttpStatus,
  Query,
  Header,
  StreamableFile,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiParam,
  ApiProduces,
  ApiQuery,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { CurrentOrgId } from '../organizations/current-org.decorator';
import { OrgMemberGuard } from '../organizations/org-member.guard';
import { ProfileDataService } from './profile-data.service';
import { LimitReachedDto } from './profile-limit';
import { ReplaceTextService } from './replace-text.service';
import {
  CreateProfileDataDto,
  DuplicateProfileDataDto,
  UpdateProfileDataDto,
} from './dto/profile-data.dto';
import {
  ProfileDataPageDto,
  ProfileDataQueryDto,
} from './dto/profile-data-summary.dto';
import {
  ReplacePreviewDto,
  ReplacePreviewResultDto,
  ReplaceResultDto,
  ReplaceTextDto,
} from './dto/replace-text.dto';
import { ProfileData as ProfileDataDto } from '../generated/dto/profile_data';

@ApiTags('profile-data')
@ApiBearerAuth()
@ApiParam({
  name: 'orgId',
  type: String,
  description: 'Organization that owns the records, from GET /api/orgs',
})
@ApiResponse({
  status: 404,
  description: 'The user is not a member of the organization',
})
@UseGuards(CommonJwtAuthGuard, OrgMemberGuard)
@Controller('api/orgs/:orgId/profile-data')
export class ProfileDataController {
  constructor(
    private readonly profileDataService: ProfileDataService,
    private readonly replaceTextService: ReplaceTextService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create new profile data record' })
  @ApiResponse({
    status: 201,
    description: 'Profile data successfully created',
    type: ProfileDataDto,
  })
  @ApiResponse({
    status: 403,
    description: 'The organization has as many records as it may have',
    type: LimitReachedDto,
  })
  async create(
    @CurrentOrgId() orgId: string,
    @CurrentUserId() userId: string,
    @Body() createProfileDataDto: CreateProfileDataDto,
  ) {
    return this.profileDataService.create(orgId, userId, createProfileDataDto);
  }

  @Get()
  @ApiOperation({
    summary: 'List profile data records of the organization, newest first',
    description:
      'Paged by cursor. Items are summaries without the document: GET /:id for the whole record.',
  })
  @ApiResponse({
    status: 200,
    description: 'A page of summaries',
    type: ProfileDataPageDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid limit, cursor or q' })
  async findPage(
    @CurrentOrgId() orgId: string,
    @Query() query: ProfileDataQueryDto,
  ): Promise<ProfileDataPageDto> {
    return this.profileDataService.findPage(orgId, query);
  }

  @Get(':id/photo')
  @Header('Cache-Control', 'private, max-age=31536000, immutable')
  @ApiOperation({
    summary: 'Get the uploaded photo (basics.image) of a profile data record',
    description:
      'Lists link here with ?v=<updatedAt>, so a changed record gets a new URL and the answer can be cached.',
  })
  @ApiQuery({ name: 'v', required: false, type: String })
  @ApiProduces('image/png', 'image/jpeg')
  @ApiResponse({
    status: 200,
    description: 'The photo',
    schema: { type: 'string', format: 'binary' },
  })
  @ApiResponse({
    status: 404,
    description: 'Profile data not found, or it has no uploaded photo',
  })
  async findPhoto(
    @CurrentOrgId() orgId: string,
    @Param('id') id: string,
  ): Promise<StreamableFile> {
    const photo = await this.profileDataService.findPhoto(id, orgId);
    return new StreamableFile(photo.bytes, { type: photo.type });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get profile data record by ID' })
  @ApiResponse({
    status: 200,
    description: 'Profile data record found',
    type: ProfileDataDto,
  })
  @ApiResponse({ status: 404, description: 'Profile data not found' })
  async findOne(@CurrentOrgId() orgId: string, @Param('id') id: string) {
    return this.profileDataService.findOne(id, orgId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update profile data record by ID' })
  @ApiResponse({
    status: 200,
    description: 'Profile data successfully updated',
    type: ProfileDataDto,
  })
  @ApiResponse({ status: 404, description: 'Profile data not found' })
  @ApiResponse({
    status: 409,
    description: 'The record was changed since the given `updatedAt`',
  })
  async update(
    @CurrentOrgId() orgId: string,
    @Param('id') id: string,
    @Body() updateProfileDataDto: UpdateProfileDataDto,
  ) {
    return this.profileDataService.update(id, orgId, updateProfileDataDto);
  }

  @Post('replace/preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Find a text in all or chosen profile data of the organization',
    description:
      'Shows what POST .../replace would change; stores nothing. Only text is searched, not links, emails, phones, dates or ids.',
  })
  @ApiResponse({
    status: 200,
    description: 'The matches by record',
    type: ReplacePreviewResultDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid find, replacement or profileIds',
  })
  @ApiResponse({
    status: 404,
    description:
      'The user is not a member of the organization, or a record of profileIds is not in it',
  })
  async previewReplace(
    @CurrentOrgId() orgId: string,
    @Body() dto: ReplacePreviewDto,
  ): Promise<ReplacePreviewResultDto> {
    return this.replaceTextService.preview(orgId, dto);
  }

  @Post('replace')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Replace a text in the chosen values of profile data',
    description:
      'Takes the same text and options as the preview and the values to change from its answer. Changes all of them or none.',
  })
  @ApiResponse({
    status: 200,
    description: 'How much was changed',
    type: ReplaceResultDto,
  })
  @ApiResponse({
    status: 400,
    description: 'A path has no match, or its new value would not be valid',
  })
  @ApiResponse({
    status: 409,
    description: 'A record was changed or deleted since the preview',
  })
  async replace(
    @CurrentOrgId() orgId: string,
    @Body() dto: ReplaceTextDto,
  ): Promise<ReplaceResultDto> {
    return this.replaceTextService.replace(orgId, dto);
  }

  @Post(':id/duplicate')
  @ApiOperation({
    summary: 'Duplicate a profile data record',
    description:
      'Creates a copy in the same organization, authored by the current user. Without a title it is "<title> (copy)"; the project of the source is not copied.',
  })
  @ApiBody({ type: DuplicateProfileDataDto, required: false })
  @ApiResponse({
    status: 201,
    description: 'The new copy',
    type: ProfileDataDto,
  })
  @ApiResponse({ status: 404, description: 'Profile data not found' })
  @ApiResponse({
    status: 403,
    description: 'The organization has as many records as it may have',
    type: LimitReachedDto,
  })
  async duplicate(
    @CurrentOrgId() orgId: string,
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() names?: DuplicateProfileDataDto,
  ) {
    return this.profileDataService.duplicate(id, orgId, userId, names);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete profile data record by ID' })
  @ApiResponse({
    status: 200,
    description: 'Profile data successfully deleted',
  })
  @ApiResponse({ status: 404, description: 'Profile data not found' })
  @ApiResponse({
    status: 409,
    description: 'The profile data is used by resumes',
  })
  async remove(@CurrentOrgId() orgId: string, @Param('id') id: string) {
    return this.profileDataService.remove(id, orgId);
  }
}
