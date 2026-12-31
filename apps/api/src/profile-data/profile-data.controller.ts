import {
  Controller,
  Get,
  Post,
  Put,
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
  ApiProduces,
  ApiQuery,
} from '@nestjs/swagger';
import {
  CommonJwtAuthGuard,
  CurrentAccount,
  CurrentUserId,
  type Account,
} from '@repo/common-auth';
import { ProfileDataService } from './profile-data.service';
import { LimitReachedDto } from '../entitlements/limit-reached';
import { ChosenProfilesService } from './chosen-profiles.service';
import {
  ChangedProfilesDto,
  ChangeLooksDto,
  DuplicatedProfilesDto,
  DuplicateProfilesDto,
  MarkMainDto,
  ShareProfilesDto,
} from './dto/chosen-profiles.dto';
import { ReplaceTextService } from './replace-text.service';
import {
  CreateProfileDataDto,
  DuplicateProfileDataDto,
  ProfileDataDto,
  UpdateProfileDataDto,
} from './dto/profile-data.dto';
import {
  ProfileDataPageDto,
  FreeTitleDto,
  FreeTitleQueryDto,
  ProfileDataQueryDto,
  ProfileIdsDto,
  ProfileIdsQueryDto,
} from './dto/profile-data-summary.dto';
import {
  ReplacePreviewDto,
  ReplacePreviewResultDto,
  ReplaceResultDto,
  ReplaceTextDto,
} from './dto/replace-text.dto';

@ApiTags('profile-data')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/profile-data')
export class ProfileDataController {
  constructor(
    private readonly profileDataService: ProfileDataService,
    private readonly replaceTextService: ReplaceTextService,
    private readonly chosenProfilesService: ChosenProfilesService,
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
    description:
      'The user has as many records, or different names in them, as they may have',
    type: LimitReachedDto,
  })
  async create(
    @CurrentAccount() account: Account,
    @Body() createProfileDataDto: CreateProfileDataDto,
  ) {
    return this.profileDataService.create(account, createProfileDataDto);
  }

  @Get()
  @ApiOperation({
    summary: 'List profile data records of the user, newest first by default',
    description:
      'Paged by cursor. Items are summaries without the document: GET /:id for the whole record.',
  })
  @ApiResponse({
    status: 200,
    description: 'A page of summaries',
    type: ProfileDataPageDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid limit, cursor, q, sort or group',
  })
  async findPage(
    @CurrentUserId() userId: string,
    @Query() query: ProfileDataQueryDto,
  ): Promise<ProfileDataPageDto> {
    return this.profileDataService.findPage(userId, query);
  }

  // These come before `:id`, which would take them
  @Get('ids')
  @ApiOperation({
    summary: 'All records of a list or of one of its groups, to choose them',
    description: 'In the order of the list, without pages.',
  })
  @ApiResponse({ status: 200, type: ProfileIdsDto })
  async findIds(
    @CurrentUserId() userId: string,
    @Query() query: ProfileIdsQueryDto,
  ): Promise<ProfileIdsDto> {
    return this.profileDataService.findIds(userId, query);
  }

  @Get('free-title')
  @ApiOperation({ summary: 'Suggest a title for a new record' })
  @ApiResponse({ status: 200, type: FreeTitleDto })
  async freeTitle(
    @CurrentUserId() userId: string,
    @Query() query: FreeTitleQueryDto,
  ): Promise<FreeTitleDto> {
    return this.profileDataService.freeTitle(userId, query);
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
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<StreamableFile> {
    const photo = await this.profileDataService.findPhoto(id, userId);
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
  async findOne(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.profileDataService.findOne(id, userId);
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
    status: 403,
    description: 'The user would have too many different names in the records',
    type: LimitReachedDto,
  })
  @ApiResponse({
    status: 409,
    description: 'The record was changed since the given `updatedAt`',
  })
  async update(
    @CurrentAccount() account: Account,
    @Param('id') id: string,
    @Body() updateProfileDataDto: UpdateProfileDataDto,
  ) {
    return this.profileDataService.update(id, account, updateProfileDataDto);
  }

  @Post('replace/preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Find a text in the chosen profile data of the user, or in all',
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
    description: 'Invalid find or replacement',
  })
  async previewReplace(
    @CurrentUserId() userId: string,
    @Body() dto: ReplacePreviewDto,
  ): Promise<ReplacePreviewResultDto> {
    return this.replaceTextService.preview(userId, dto);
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
    status: 403,
    description: 'The user would have too many different names in the records',
    type: LimitReachedDto,
  })
  @ApiResponse({
    status: 409,
    description: 'A record was changed or deleted since the preview',
  })
  async replace(
    @CurrentAccount() account: Account,
    @Body() dto: ReplaceTextDto,
  ): Promise<ReplaceResultDto> {
    return this.replaceTextService.replace(account, dto);
  }

  @Post('look')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Give the chosen profile data one look' })
  @ApiResponse({ status: 200, type: ChangedProfilesDto })
  @ApiResponse({
    status: 400,
    description: 'Invalid look, or there is no such template',
  })
  @ApiResponse({ status: 404, description: 'None of them is there' })
  changeLooks(
    @CurrentUserId() userId: string,
    @Body() dto: ChangeLooksDto,
  ): Promise<ChangedProfilesDto> {
    return this.chosenProfilesService.changeLooks(userId, dto);
  }

  @Post('sharing')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Say what employees may do with the chosen profile data of them',
    description:
      'Each names the employee it is for, so that nobody else gets it',
  })
  @ApiResponse({ status: 200, type: ChangedProfilesDto })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  @ApiResponse({
    status: 404,
    description: 'None of them is there, or all have another employee by now',
  })
  share(
    @CurrentUserId() userId: string,
    @Body() dto: ShareProfilesDto,
  ): Promise<ChangedProfilesDto> {
    return this.chosenProfilesService.share(userId, dto);
  }

  @Post('duplicate')
  @ApiOperation({
    summary: 'Copy the chosen profile data of a company for a client',
    description:
      'Makes all copies or none. They keep the title, the look and the employee, who does not see them',
  })
  @ApiResponse({ status: 201, type: DuplicatedProfilesDto })
  @ApiResponse({
    status: 403,
    description: 'The user manages no company, or it has no room for all',
    type: LimitReachedDto,
  })
  @ApiResponse({ status: 404, description: 'None of them is there' })
  duplicateMany(
    @CurrentAccount() account: Account,
    @Body() dto: DuplicateProfilesDto,
  ): Promise<DuplicatedProfilesDto> {
    return this.chosenProfilesService.duplicate(account, dto);
  }

  @Put(':id/main')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Mark a profile data record of a company as main, or take it back',
    description: 'Does not change `updatedAt`',
  })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  @ApiResponse({ status: 404, description: 'Profile data not found' })
  markMain(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() { isMain }: MarkMainDto,
  ): Promise<void> {
    return this.chosenProfilesService.markMain(userId, id, isMain);
  }

  @Post(':id/duplicate')
  @ApiOperation({
    summary: 'Duplicate a profile data record',
    description:
      'Creates a copy. Without a title it is "<title> (copy)"; the project of the source is not copied.',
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
    description:
      'The user has as many records, or different names in them, as they may have',
    type: LimitReachedDto,
  })
  async duplicate(
    @CurrentAccount() account: Account,
    @Param('id') id: string,
    @Body() names?: DuplicateProfileDataDto,
  ) {
    return this.profileDataService.duplicate(id, account, names);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete profile data record by ID' })
  @ApiResponse({
    status: 200,
    description: 'Profile data successfully deleted',
  })
  @ApiResponse({ status: 404, description: 'Profile data not found' })
  async remove(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.profileDataService.remove(id, userId);
  }
}
