import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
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
  CommonJwtAuthGuard,
  CurrentAccount,
  CurrentUserId,
} from '@repo/common-auth';
import {
  LimitReachedDto,
  ServiceLimitReachedDto,
} from '../entitlements/limit-reached';
import {
  CreateLetterDto,
  LastVacancyDto,
  LetterDto,
  LettersDto,
  LetterTextDto,
} from './dto/letter.dto';
import { TailoringConflictDto, TailoringQueryDto } from './dto/tailoring.dto';
import { LettersService } from './letters.service';

@ApiTags('Letters')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/letters')
export class LettersController {
  constructor(private readonly letters: LettersService) {}

  @Get()
  @ApiOperation({
    summary: 'The cover letters for a profile, and whether another is possible',
  })
  @ApiResponse({ status: 200, type: LettersDto })
  of(
    @CurrentAccount() account: Account,
    @Query() { profileId }: TailoringQueryDto,
  ): Promise<LettersDto> {
    return this.letters.of(account, profileId);
  }

  @Post()
  @HttpCode(202)
  @ApiOperation({
    summary: 'Ask for a cover letter for a vacancy, as one AI action',
  })
  @ApiResponse({
    status: 202,
    description: 'Accepted: ask for the letters until the first one is over',
    type: LettersDto,
  })
  @ApiResponse({
    status: 403,
    description: 'A limit of the account is reached',
    type: LimitReachedDto,
  })
  @ApiResponse({ status: 404, description: 'No profile with this id' })
  @ApiResponse({
    status: 409,
    description: 'Another letter of the user is being written',
    type: TailoringConflictDto,
  })
  @ApiResponse({
    status: 503,
    description:
      'Switched off, or the requests of the day are used up (`SERVICE_LIMIT_REACHED`)',
    type: ServiceLimitReachedDto,
  })
  add(
    @CurrentAccount() account: Account,
    @Body() dto: CreateLetterDto,
  ): Promise<LettersDto> {
    return this.letters.add(account, dto);
  }

  @Get('last-vacancy')
  @ApiOperation({
    summary: 'The vacancy the user sent last, for edits or for a letter',
  })
  @ApiResponse({ status: 200, type: LastVacancyDto })
  lastVacancy(@CurrentUserId() userId: string): Promise<LastVacancyDto> {
    return this.letters.lastVacancy(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'A letter that is written' })
  @ApiResponse({ status: 200, type: LetterDto })
  @ApiResponse({ status: 404, description: 'No letter with this id' })
  letter(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<LetterDto> {
    return this.letters.letter(userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Keep what the user made of a letter' })
  @ApiResponse({ status: 200, type: LetterDto })
  @ApiResponse({ status: 404, description: 'No letter with this id' })
  change(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() { text }: LetterTextDto,
  ): Promise<LetterDto> {
    return this.letters.change(userId, id, text);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a letter, or a request that failed' })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 404, description: 'No finished letter with this id' })
  dismiss(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.letters.dismiss(userId, id);
  }
}
