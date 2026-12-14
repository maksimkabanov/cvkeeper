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
  ApiParam,
  ApiProduces,
  ApiQuery,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { CurrentOrgId } from '../organizations/current-org.decorator';
import { OrgMemberGuard } from '../organizations/org-member.guard';
import { ProfileDataService } from './profile-data.service';
import {
  CreateProfileDataDto,
  UpdateProfileDataDto,
} from './dto/profile-data.dto';
import {
  ProfileDataPageDto,
  ProfileDataQueryDto,
} from './dto/profile-data-summary.dto';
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
  constructor(private readonly profileDataService: ProfileDataService) {}

  @Post()
  @ApiOperation({ summary: 'Create new profile data record' })
  @ApiResponse({
    status: 201,
    description: 'Profile data successfully created',
    type: ProfileDataDto,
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
  async update(
    @CurrentOrgId() orgId: string,
    @Param('id') id: string,
    @Body() updateProfileDataDto: UpdateProfileDataDto,
  ) {
    return this.profileDataService.update(id, orgId, updateProfileDataDto);
  }

  @Post(':id/duplicate')
  @ApiOperation({
    summary: 'Duplicate a profile data record',
    description:
      'Creates a copy in the same organization, titled "<title> (copy)", authored by the current user.',
  })
  @ApiResponse({
    status: 201,
    description: 'The new copy',
    type: ProfileDataDto,
  })
  @ApiResponse({ status: 404, description: 'Profile data not found' })
  async duplicate(
    @CurrentOrgId() orgId: string,
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ) {
    return this.profileDataService.duplicate(id, orgId, userId);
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
