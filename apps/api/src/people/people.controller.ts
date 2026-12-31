import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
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
import { CompaniesGuard } from '../companies/companies.guard';
import { ComparePeopleDto, ComparisonDto } from './comparison.dto';
import { ComparisonService } from './comparison.service';
import { PeopleFoundDto, PeopleSearchDto } from './people.dto';
import { PeopleService } from './people.service';

@ApiTags('people')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard, CompaniesGuard)
@Controller('api/company/people')
export class PeopleController {
  constructor(
    private readonly people: PeopleService,
    private readonly comparison: ComparisonService,
  ) {}

  /** A POST: what a company looks for does not belong into the logs of addresses. */
  @Post('search')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Find people of the company by what their profiles say',
    description:
      'At least one thing must be asked for. Usual spellings of a technology and its versions count as one.',
  })
  @ApiResponse({ status: 200, type: PeopleFoundDto })
  @ApiResponse({ status: 400, description: 'Nothing is asked for' })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  search(
    @CurrentUserId() userId: string,
    @Body() dto: PeopleSearchDto,
  ): Promise<PeopleFoundDto> {
    return this.people.search(userId, dto);
  }

  /** A POST too, as there may be many people. */
  @Post('compare')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Compare employees of the company by technologies',
    description:
      'Reads all profiles of each. An employee who is not of the company is left out.',
  })
  @ApiResponse({ status: 200, type: ComparisonDto })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  compare(
    @CurrentUserId() userId: string,
    @Body() dto: ComparePeopleDto,
  ): Promise<ComparisonDto> {
    return this.comparison.compare(userId, dto);
  }
}
