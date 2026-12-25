import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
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
  CreateTailoringDto,
  TailoringConflictDto,
  TailoringDto,
  TailoringQueryDto,
  TailoringStatusDto,
  WordAnswersDto,
} from './dto/tailoring.dto';
import { TailoringService } from './tailoring.service';

@ApiTags('Tailoring')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/tailorings')
export class TailoringController {
  constructor(private readonly tailoring: TailoringService) {}

  @Get()
  @ApiOperation({
    summary: 'Whether the user may tailor a profile, and how the last one goes',
  })
  @ApiResponse({ status: 200, type: TailoringStatusDto })
  status(
    @CurrentAccount() account: Account,
    @Query() { profileId }: TailoringQueryDto,
  ): Promise<TailoringStatusDto> {
    return this.tailoring.status(account, profileId);
  }

  @Post()
  @HttpCode(202)
  @ApiOperation({ summary: 'Ask for edits of a profile for a vacancy' })
  @ApiResponse({
    status: 202,
    description:
      'Accepted: ask for the status until `job` is over. Earlier edits for this profile are gone',
    type: TailoringStatusDto,
  })
  @ApiResponse({
    status: 403,
    description: 'A limit of the account is reached',
    type: LimitReachedDto,
  })
  @ApiResponse({ status: 404, description: 'No profile with this id' })
  @ApiResponse({
    status: 409,
    description:
      'The profile was saved since, or another vacancy of the user is being read',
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
    @Body() dto: CreateTailoringDto,
  ): Promise<TailoringStatusDto> {
    return this.tailoring.add(account, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'The suggested edits' })
  @ApiResponse({ status: 200, type: TailoringDto })
  @ApiResponse({ status: 404, description: 'No edits with this id' })
  result(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<TailoringDto> {
    return this.tailoring.result(userId, id);
  }

  @Post(':id/wording')
  @HttpCode(202)
  @ApiOperation({
    summary: 'Word what the user says about requirements the profile lacks',
    description:
      'Once for each tailoring, without using a request of the plan. Ask for the edits until `wording` is over',
  })
  @ApiResponse({ status: 202, type: TailoringDto })
  @ApiResponse({
    status: 403,
    description: 'Failed too often today',
    type: LimitReachedDto,
  })
  @ApiResponse({ status: 404, description: 'No edits with this id' })
  @ApiResponse({
    status: 409,
    description: 'The profile was saved since, or it was asked for already',
    type: TailoringConflictDto,
  })
  @ApiResponse({
    status: 503,
    description:
      'Switched off, or the requests of the day are used up (`SERVICE_LIMIT_REACHED`)',
    type: ServiceLimitReachedDto,
  })
  word(
    @CurrentAccount() account: Account,
    @Param('id') id: string,
    @Body() dto: WordAnswersDto,
  ): Promise<TailoringDto> {
    return this.tailoring.word(account, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Forget a request that is over, with its edits' })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 404, description: 'No finished request with this id' })
  dismiss(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.tailoring.dismiss(userId, id);
  }
}
