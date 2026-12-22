import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { PreferencesDto, UpdatePreferencesDto } from './dto/preferences.dto';
import { PreferencesService } from './preferences.service';

@ApiTags('preferences')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/preferences')
export class PreferencesController {
  constructor(private readonly preferences: PreferencesService) {}

  @Get()
  @ApiOperation({ summary: 'How the user likes the workplace' })
  @ApiResponse({ status: 200, type: PreferencesDto })
  find(@CurrentUserId() userId: string): Promise<PreferencesDto> {
    return this.preferences.find(userId);
  }

  @Patch()
  @HttpCode(204)
  @ApiOperation({
    summary: 'Change the preferences of the user',
    description:
      'Each given part replaces the stored one as a whole; the others stay.',
  })
  @ApiResponse({ status: 204, description: 'Stored' })
  @ApiResponse({ status: 400, description: 'An unknown field or value' })
  update(
    @CurrentUserId() userId: string,
    @Body() dto: UpdatePreferencesDto,
  ): Promise<void> {
    return this.preferences.update(userId, dto);
  }
}
