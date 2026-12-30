import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import {
  MyDataQueryDto,
  MyOfferedProfilesDto,
  MyProfilesDto,
  MyVacanciesDto,
} from './my-data.dto';
import { MyDataService } from './my-data.service';

@ApiTags('my-data')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/my-data')
export class MyDataController {
  constructor(private readonly myData: MyDataService) {}

  @Get('profiles')
  @ApiOperation({ summary: 'A page of the profiles the user sees, whole' })
  @ApiResponse({ status: 200, type: MyProfilesDto })
  profiles(
    @CurrentUserId() userId: string,
    @Query() { cursor }: MyDataQueryDto,
  ): Promise<MyProfilesDto> {
    return this.myData.profiles(userId, cursor);
  }

  @Get('offered-profiles')
  @ApiOperation({
    summary: 'A page of the new profiles offered to the company, whole',
    description: 'Those the user sees in `/api/profile-drafts`.',
  })
  @ApiResponse({ status: 200, type: MyOfferedProfilesDto })
  offeredProfiles(
    @CurrentUserId() userId: string,
    @Query() { cursor }: MyDataQueryDto,
  ): Promise<MyOfferedProfilesDto> {
    return this.myData.offeredProfiles(userId, cursor);
  }

  @Get('vacancies')
  @ApiOperation({ summary: 'A page of the vacancies of the user, with texts' })
  @ApiResponse({ status: 200, type: MyVacanciesDto })
  vacancies(
    @CurrentUserId() userId: string,
    @Query() { cursor }: MyDataQueryDto,
  ): Promise<MyVacanciesDto> {
    return this.myData.vacancies(userId, cursor);
  }
}
