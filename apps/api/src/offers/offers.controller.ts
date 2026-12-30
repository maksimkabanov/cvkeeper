import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
import { CompaniesGuard } from '../companies/companies.guard';
import { LimitReachedDto } from '../entitlements/limit-reached';
import { SearchPageQueryDto } from '../pagination/pagination';
import {
  AddOfferPeopleDto,
  CreateOfferDto,
  OfferDto,
  OfferPageDto,
  UpdateOfferDto,
  UpdateOfferPersonDto,
} from './offers.dto';
import { OffersService } from './offers.service';

@ApiTags('offers')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard, CompaniesGuard)
@Controller('api/company/offers')
export class OffersController {
  constructor(private readonly offers: OffersService) {}

  @Get()
  @ApiOperation({ summary: 'Offers of the company, the latest change first' })
  @ApiResponse({ status: 200, type: OfferPageDto })
  @ApiResponse({ status: 400, description: 'Invalid limit or cursor' })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  findPage(
    @CurrentUserId() userId: string,
    @Query() query: SearchPageQueryDto,
  ): Promise<OfferPageDto> {
    return this.offers.findPage(userId, query);
  }

  @Post()
  @ApiOperation({ summary: 'Start an offer; clients do not see it yet' })
  @ApiResponse({ status: 201, type: OfferDto })
  @ApiResponse({ status: 400, description: 'Invalid body or template' })
  @ApiResponse({
    status: 403,
    description:
      'The user manages no company or is stopped from sharing ' +
      '(`SHARING_BLOCKED`), or the company has as many offers as it may have',
    type: LimitReachedDto,
  })
  create(
    @CurrentAccount() account: Account,
    @Body() dto: CreateOfferDto,
  ): Promise<OfferDto> {
    return this.offers.create(account, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'An offer with its people' })
  @ApiResponse({ status: 200, type: OfferDto })
  @ApiResponse({ status: 404, description: 'Offer not found' })
  findOne(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<OfferDto> {
    return this.offers.findOne(id, userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Change, open or close an offer' })
  @ApiResponse({ status: 200, type: OfferDto })
  @ApiResponse({ status: 400, description: 'Invalid body or template' })
  @ApiResponse({
    status: 403,
    description: 'The user is stopped from sharing (`SHARING_BLOCKED`)',
  })
  @ApiResponse({ status: 404, description: 'Offer not found' })
  @ApiResponse({
    status: 409,
    description:
      'Opened without people (`OFFER_EMPTY`), or `order` does not name them all',
  })
  update(
    @CurrentAccount() account: Account,
    @Param('id') id: string,
    @Body() dto: UpdateOfferDto,
  ): Promise<OfferDto> {
    return this.offers.update(id, account, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an offer; its address never works again' })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'Offer not found' })
  remove(
    @CurrentAccount() account: Account,
    @Param('id') id: string,
  ): Promise<void> {
    return this.offers.remove(id, account);
  }

  @Post(':id/people')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Add people to an offer',
    description:
      'It keeps a copy of each profile as saved now: later changes of a ' +
      'profile do not reach the client by themselves.',
  })
  @ApiResponse({ status: 200, type: OfferDto })
  @ApiResponse({ status: 400, description: 'A profile of somebody else' })
  @ApiResponse({ status: 404, description: 'Offer not found' })
  @ApiResponse({
    status: 409,
    description:
      'Too many people (`OFFER_FULL`), or no room for more resumes in all offers (`OFFERS_TOO_LARGE`)',
  })
  addPeople(
    @CurrentAccount() account: Account,
    @Param('id') id: string,
    @Body() dto: AddOfferPeopleDto,
  ): Promise<OfferDto> {
    return this.offers.addPeople(id, account, dto);
  }

  @Patch(':id/people/:personId')
  @ApiOperation({ summary: 'Change what an offer says of a person' })
  @ApiResponse({ status: 200, type: OfferDto })
  @ApiResponse({ status: 404, description: 'Offer or person not found' })
  @ApiResponse({
    status: 409,
    description: 'No room for more resumes in all offers (`OFFERS_TOO_LARGE`)',
  })
  updatePerson(
    @CurrentAccount() account: Account,
    @Param('id') id: string,
    @Param('personId') personId: string,
    @Body() dto: UpdateOfferPersonDto,
  ): Promise<OfferDto> {
    return this.offers.updatePerson(id, personId, account, dto);
  }

  @Delete(':id/people/:personId')
  @ApiOperation({ summary: 'Take a person out of an offer' })
  @ApiResponse({ status: 200, type: OfferDto })
  @ApiResponse({ status: 404, description: 'Offer or person not found' })
  @ApiResponse({
    status: 409,
    description: 'The last person of an open offer (`OFFER_EMPTY`)',
  })
  removePerson(
    @CurrentAccount() account: Account,
    @Param('id') id: string,
    @Param('personId') personId: string,
  ): Promise<OfferDto> {
    return this.offers.removePerson(id, personId, account);
  }
}
