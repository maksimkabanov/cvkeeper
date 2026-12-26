import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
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
  CompanyDto,
  CompanyNameDto,
  CompanyStatusDto,
  CreateCompanyDto,
} from './companies.dto';
import { CompaniesGuard } from './companies.guard';
import { CompaniesService } from './companies.service';

@ApiTags('company')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/company')
export class CompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  @Get()
  @ApiOperation({ summary: 'The company of the user, if any' })
  @ApiResponse({ status: 200, type: CompanyStatusDto })
  status(@CurrentAccount() account: Account): Promise<CompanyStatusDto> {
    return this.companies.status(account);
  }

  @Post()
  @UseGuards(CompaniesGuard)
  @ApiOperation({
    summary: 'Turn the account into one of a new company',
    description:
      'The user becomes its owner, and all their profiles belong to it. It cannot be undone.',
  })
  @ApiResponse({ status: 201, type: CompanyDto })
  @ApiResponse({
    status: 404,
    description: 'Companies are off, or not open to this account',
  })
  @ApiResponse({ status: 409, description: 'The account has a company' })
  create(
    @CurrentAccount() account: Account,
    @Body() { name }: CreateCompanyDto,
  ): Promise<CompanyDto> {
    return this.companies.create(account, name);
  }

  @Patch()
  @UseGuards(CompaniesGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Rename the company' })
  @ApiResponse({ status: 204, description: 'Renamed' })
  @ApiResponse({ status: 403, description: 'The user is not its owner' })
  @ApiResponse({ status: 404, description: 'Companies are off' })
  rename(
    @CurrentUserId() userId: string,
    @Body() { name }: CompanyNameDto,
  ): Promise<void> {
    return this.companies.rename(userId, name);
  }
}
