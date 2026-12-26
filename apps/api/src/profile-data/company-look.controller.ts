import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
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
import { CompanyLookService } from './company-look.service';
import { ChangedProfilesDto } from './dto/chosen-profiles.dto';
import { CompanyLookDto } from './dto/company-look.dto';

@ApiTags('company-look')
@ApiBearerAuth()
@ApiResponse({ status: 403, description: 'The user may not do this' })
@ApiResponse({ status: 404, description: 'Companies are off' })
@UseGuards(CommonJwtAuthGuard, CompaniesGuard)
@Controller('api/company/look')
export class CompanyLookController {
  constructor(private readonly looks: CompanyLookService) {}

  @Get()
  @ApiOperation({
    summary: 'The look new profiles of the company start with',
    description: 'For its managers.',
  })
  @ApiResponse({ status: 200, type: CompanyLookDto })
  find(@CurrentUserId() userId: string): Promise<CompanyLookDto> {
    return this.looks.find(userId);
  }

  @Put()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Choose the look of the company, or none',
    description: 'For its owner. Profiles there are stay as they are.',
  })
  @ApiResponse({ status: 204, description: 'Stored' })
  @ApiResponse({
    status: 400,
    description: 'Invalid look, or there is no such template',
  })
  set(
    @CurrentUserId() userId: string,
    @Body() dto: CompanyLookDto,
  ): Promise<void> {
    return this.looks.set(userId, dto);
  }

  @Post('apply')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Give the look to all profiles of the company',
    description:
      'For its owner. Each keeps its language. Readers of links that follow the profiles see it at once.',
  })
  @ApiResponse({ status: 200, type: ChangedProfilesDto })
  @ApiResponse({ status: 400, description: 'The company has no look' })
  apply(@CurrentUserId() userId: string): Promise<ChangedProfilesDto> {
    return this.looks.apply(userId);
  }
}
