import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { ExperienceDto, SaveExperienceDto } from './experience.dto';
import { ExperienceService } from './experience.service';

@ApiTags('experience')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/experience')
export class ExperienceController {
  constructor(private readonly experience: ExperienceService) {}

  @Get()
  @ApiOperation({ summary: 'All the user has done, to pick resumes from' })
  @ApiResponse({ status: 200, type: ExperienceDto })
  find(@CurrentUserId() userId: string): Promise<ExperienceDto> {
    return this.experience.find(userId);
  }

  @Put()
  @ApiOperation({ summary: 'Save it as a whole; resumes stay as they are' })
  @ApiResponse({ status: 200, type: ExperienceDto })
  @ApiResponse({ status: 403, description: 'An account of a company' })
  @ApiResponse({ status: 409, description: 'Changed since it was loaded' })
  save(
    @CurrentUserId() userId: string,
    @Body() dto: SaveExperienceDto,
  ): Promise<ExperienceDto> {
    return this.experience.save(userId, dto);
  }
}
