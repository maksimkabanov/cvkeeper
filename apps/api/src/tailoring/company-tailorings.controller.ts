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
import {
  type Account,
  CommonJwtAuthGuard,
  CurrentAccount,
} from '@repo/common-auth';
import { CompaniesGuard } from '../companies/companies.guard';
import {
  LimitReachedDto,
  ServiceLimitReachedDto,
} from '../entitlements/limit-reached';
import {
  CreateTailoringsDto,
  TailoringConflictDto,
  TailoringsDto,
} from './dto/tailoring.dto';
import { TailoringService } from './tailoring.service';

/** One vacancy for many profiles; the edits of each are at `/api/tailorings`. */
@ApiTags('Tailoring')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard, CompaniesGuard)
@Controller('api/company/tailorings')
export class CompanyTailoringsController {
  constructor(private readonly tailoring: TailoringService) {}

  @Get()
  @ApiOperation({
    summary: 'What a manager has asked for lately, for all profiles',
  })
  @ApiResponse({ status: 200, type: TailoringsDto })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  recent(@CurrentAccount() account: Account): Promise<TailoringsDto> {
    return this.tailoring.recent(account);
  }

  @Post()
  @HttpCode(202)
  @ApiOperation({
    summary: 'Ask for edits of many profiles of a company for one vacancy',
    description:
      'All of them or none. Earlier edits of the user for these profiles are gone',
  })
  @ApiResponse({ status: 202, type: TailoringsDto })
  @ApiResponse({
    status: 403,
    description:
      'A limit of the company has no room for all of them, or the user manages no company',
    type: LimitReachedDto,
  })
  @ApiResponse({ status: 404, description: 'One of the profiles is not there' })
  @ApiResponse({
    status: 409,
    description: 'Another vacancy of the user is being read',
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
    @Body() dto: CreateTailoringsDto,
  ): Promise<TailoringsDto> {
    return this.tailoring.addMany(account, dto);
  }
}
