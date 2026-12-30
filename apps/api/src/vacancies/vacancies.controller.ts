import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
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
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { SearchPageQueryDto } from '../pagination/pagination';
import { KeptVacancyDto, VacancyPageDto } from './vacancies.dto';
import { VacanciesService } from './vacancies.service';

@ApiTags('Vacancies')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/vacancies')
export class VacanciesController {
  constructor(private readonly vacancies: VacanciesService) {}

  @Get()
  @ApiOperation({
    summary: 'The vacancies the user had edits or letters made for',
    description:
      'The last used first, without their texts. Only the user sees them, also in a company.',
  })
  @ApiResponse({ status: 200, type: VacancyPageDto })
  page(
    @CurrentUserId() userId: string,
    @Query() query: SearchPageQueryDto,
  ): Promise<VacancyPageDto> {
    return this.vacancies.page(userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'A vacancy with its text' })
  @ApiResponse({ status: 200, type: KeptVacancyDto })
  @ApiResponse({ status: 404, description: 'No vacancy with this id' })
  one(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<KeptVacancyDto> {
    return this.vacancies.one(userId, id);
  }

  @Put(':id/profiles/:profileId')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Remember that its edits were saved into a profile',
  })
  @ApiResponse({ status: 204 })
  @ApiResponse({
    status: 404,
    description: 'No vacancy or no profile with this id',
  })
  addProfile(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Param('profileId') profileId: string,
  ): Promise<void> {
    return this.vacancies.addProfile(userId, id, profileId);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Delete a vacancy; profiles and letters made for it stay',
  })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 404, description: 'No vacancy with this id' })
  remove(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.vacancies.remove(userId, id);
  }
}
