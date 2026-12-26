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
import {
  AnonymizeDto,
  AnonymousResumeDto,
  ClientNamesDto,
  CompanyBrandDto,
  NamedResumeBrandDto,
} from './anonymous-resumes.dto';
import { AnonymousResumesService } from './anonymous-resumes.service';

@ApiTags('company-resumes')
@ApiBearerAuth()
@ApiResponse({
  status: 403,
  description: 'The user manages no company, where only managers are let in',
})
@ApiResponse({ status: 404, description: 'Companies are off' })
@UseGuards(CommonJwtAuthGuard, CompaniesGuard)
@Controller('api/company')
export class AnonymousResumesController {
  constructor(private readonly resumes: AnonymousResumesService) {}

  @Get('brand')
  @ApiOperation({ summary: 'The logo and the contacts of the company' })
  @ApiResponse({ status: 200, type: CompanyBrandDto })
  brand(@CurrentUserId() userId: string): Promise<CompanyBrandDto> {
    return this.resumes.brand(userId);
  }

  @Put('brand')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Replace the logo and the contacts as a whole' })
  @ApiResponse({ status: 204, description: 'Stored' })
  setBrand(
    @CurrentUserId() userId: string,
    @Body() brand: CompanyBrandDto,
  ): Promise<void> {
    return this.resumes.setBrand(userId, brand);
  }

  @Get('named-resume-brand')
  @ApiOperation({
    summary: 'What stands above a resume that names the person',
    description:
      'For everybody in the company, to preview and print; empty when nothing does.',
  })
  @ApiResponse({ status: 200, type: NamedResumeBrandDto })
  namedBrand(@CurrentUserId() userId: string): Promise<NamedResumeBrandDto> {
    return this.resumes.namedBrand(userId);
  }

  @Put('client-names')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Decide what anonymous resumes say instead of names of clients',
    description: 'For all resumes of the company, those behind links too.',
  })
  @ApiResponse({ status: 204, description: 'Stored' })
  setClientNames(
    @CurrentUserId() userId: string,
    @Body() { names }: ClientNamesDto,
  ): Promise<void> {
    return this.resumes.setClientNames(userId, names);
  }

  @Post('anonymous-resume')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'A resume without what names the person, to preview and print',
    description:
      'Names inside texts are found only when written as in their own fields: ' +
      'the user must look at the result.',
  })
  @ApiResponse({ status: 200, type: AnonymousResumeDto })
  anonymize(
    @CurrentUserId() userId: string,
    @Body() body: AnonymizeDto,
  ): Promise<AnonymousResumeDto> {
    return this.resumes.anonymize(userId, body);
  }
}
