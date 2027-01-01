import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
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
  LimitReachedDto,
  ServiceLimitReachedDto,
} from '../entitlements/limit-reached';
import { CreatePickDto, PickDto, PickStatusDto } from './dto/pick.dto';
import { TailoringConflictDto } from './dto/tailoring.dto';
import { PicksService } from './picks.service';

@ApiTags('Picks')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/experience/picks')
export class PicksController {
  constructor(private readonly picks: PicksService) {}

  @Get()
  @ApiOperation({
    summary:
      'Whether the user may ask what of their history suits a vacancy, and how the last request goes',
  })
  @ApiResponse({ status: 200, type: PickStatusDto })
  status(@CurrentAccount() account: Account): Promise<PickStatusDto> {
    return this.picks.status(account);
  }

  @Post()
  @HttpCode(202)
  @ApiOperation({
    summary: 'Ask what of the history suits a vacancy',
    description:
      'Uses one request of the plan, which also pays for the first tailoring to this vacancy of a resume made afterwards and named at `/api/vacancies/{id}/profiles/{profileId}`',
  })
  @ApiResponse({
    status: 202,
    description: 'Accepted: ask for the status until `job` is over',
    type: PickStatusDto,
  })
  @ApiResponse({ status: 400, description: 'The history is empty' })
  @ApiResponse({
    status: 403,
    description: 'A limit is reached, or an account of a company',
    type: LimitReachedDto,
  })
  @ApiResponse({
    status: 409,
    description:
      'The history was saved since, or another vacancy of the user is being read',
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
    @Body() dto: CreatePickDto,
  ): Promise<PickStatusDto> {
    return this.picks.add(account, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'What suits the vacancy' })
  @ApiResponse({ status: 200, type: PickDto })
  @ApiResponse({ status: 404, description: 'No picks with this id' })
  result(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<PickDto> {
    return this.picks.result(userId, id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Forget a request that is over, with its picks' })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 404, description: 'No finished request with this id' })
  dismiss(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.picks.dismiss(userId, id);
  }
}
