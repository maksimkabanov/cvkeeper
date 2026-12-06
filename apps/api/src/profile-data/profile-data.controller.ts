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
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { ProfileDataService } from './profile-data.service';
import {
  CreateProfileDataDto,
  UpdateProfileDataDto,
} from './dto/profile-data.dto';
import { ProfileData as ProfileDataDto } from '../generated/dto/profile_data';

@ApiTags('profile-data')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/profile-data')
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
    @CurrentUserId() userId: string,
    @Body() createProfileDataDto: CreateProfileDataDto,
  ) {
    return this.profileDataService.create(userId, createProfileDataDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all profile data records for authenticated user',
  })
  @ApiResponse({
    status: 200,
    description: 'List of profile data records',
    type: [ProfileDataDto],
  })
  async findAll(@CurrentUserId() userId: string) {
    return this.profileDataService.findAll(userId);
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
  async update(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() updateProfileDataDto: UpdateProfileDataDto,
  ) {
    return this.profileDataService.update(id, userId, updateProfileDataDto);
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
