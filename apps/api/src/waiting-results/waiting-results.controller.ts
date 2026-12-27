import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { SeenResultsDto, WaitingResultsDto } from './waiting-results.dto';
import { WaitingResultsService } from './waiting-results.service';

@ApiTags('Waiting results')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/waiting-results')
export class WaitingResultsController {
  constructor(private readonly results: WaitingResultsService) {}

  @Get()
  @ApiOperation({
    summary: 'What is being done for the user, or is done and waits for them',
  })
  @ApiResponse({ status: 200, type: WaitingResultsDto })
  find(@CurrentUserId() userId: string): Promise<WaitingResultsDto> {
    return this.results.of(userId);
  }

  @Post('seen')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Tell no more about requests for edits or letters that are over',
    description:
      'The results stay with their profiles. Unknown ids are ignored',
  })
  @ApiResponse({ status: 204 })
  see(
    @CurrentUserId() userId: string,
    @Body() { ids }: SeenResultsDto,
  ): Promise<void> {
    return this.results.see(userId, ids);
  }
}
