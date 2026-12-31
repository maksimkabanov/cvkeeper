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
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { LimitReachedDto } from '../entitlements/limit-reached';
import { CompaniesGuard } from './companies.guard';
import {
  AddedEmployeesDto,
  AlikeEmployeesDto,
  AllEmployeesDto,
  AllEmployeesQueryDto,
  AssignedProfilesDto,
  ComparedPeopleDto,
  CreateEmployeeDto,
  CreateEmployeesDto,
  EmployeeDto,
  EmployeeListDto,
  EmployeeQueryDto,
  EmployeeTailoringDto,
  PeopleOfProfilesDto,
  ProfilesToGiveDto,
  ProfileWithoutEmployeeDto,
  SetEmployeeTailoringDto,
  UpdateEmployeeDto,
} from './employees.dto';
import { EmployeesService } from './employees.service';

@ApiTags('employees')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard, CompaniesGuard)
@Controller('api/company/employees')
export class EmployeesController {
  constructor(private readonly employees: EmployeesService) {}

  @Get()
  @ApiOperation({ summary: 'A page of the employees of the company, by name' })
  @ApiResponse({ status: 200, type: EmployeeListDto })
  @ApiResponse({ status: 400, description: 'Invalid page parameters' })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  findPage(
    @CurrentUserId() userId: string,
    @Query() query: EmployeeQueryDto,
  ): Promise<EmployeeListDto> {
    return this.employees.findPage(userId, query);
  }

  @Get('all')
  @ApiOperation({
    summary: 'All employees a search finds, by name, to select them',
  })
  @ApiResponse({ status: 200, type: AllEmployeesDto })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  findAll(
    @CurrentUserId() userId: string,
    @Query() query: AllEmployeesQueryDto,
  ): Promise<AllEmployeesDto> {
    return this.employees.findAll(userId, query);
  }

  @Get('tailoring')
  @ApiOperation({ summary: 'How much employees may tailor, and have' })
  @ApiResponse({ status: 200, type: EmployeeTailoringDto })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  tailoring(@CurrentUserId() userId: string): Promise<EmployeeTailoringDto> {
    return this.employees.tailoring(userId);
  }

  @Put('tailoring')
  @ApiOperation({
    summary: 'Let employees tailor their profiles, or no longer',
    description:
      'The company pays with its AI actions. It works while the company has a paid plan.',
  })
  @ApiResponse({ status: 200, type: EmployeeTailoringDto })
  @ApiResponse({ status: 403, description: 'The user is not the owner' })
  setTailoring(
    @CurrentUserId() userId: string,
    @Body() dto: SetEmployeeTailoringDto,
  ): Promise<EmployeeTailoringDto> {
    return this.employees.setTailoring(userId, dto);
  }

  @Post()
  @ApiOperation({ summary: 'Add an employee' })
  @ApiResponse({ status: 201, type: EmployeeDto })
  @ApiResponse({
    status: 403,
    description:
      'The user manages no company, or it has as many employees as it may have',
    type: LimitReachedDto,
  })
  create(
    @CurrentUserId() userId: string,
    @Body() dto: CreateEmployeeDto,
  ): Promise<EmployeeDto> {
    return this.employees.create(userId, dto);
  }

  @Post('batch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Add the employees of a list, all or none',
    description:
      'Who has the email of an employee already is left out. People without an email are always added, as names may repeat. Nobody is changed, deleted or invited.',
  })
  @ApiResponse({ status: 200, type: AddedEmployeesDto })
  @ApiResponse({
    status: 403,
    description:
      'The user manages no company, or they are more than it may have: nobody is added',
    type: LimitReachedDto,
  })
  addMany(
    @CurrentUserId() userId: string,
    @Body() { employees }: CreateEmployeesDto,
  ): Promise<AddedEmployeesDto> {
    return this.employees.addMany(userId, employees);
  }

  @Post('alike')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'The employees who may be among the people of a list, by name',
    description:
      'By the email or by the name, in any alphabet. Nothing is stored or changed.',
  })
  @ApiResponse({ status: 200, type: AlikeEmployeesDto })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  alike(
    @CurrentUserId() userId: string,
    @Body() dto: ComparedPeopleDto,
  ): Promise<AlikeEmployeesDto> {
    return this.employees.alike(userId, dto);
  }

  @Post('missing')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Which of the profiles have no employee, newest first',
    description: 'Nothing is stored or changed.',
  })
  @ApiResponse({ status: 200, type: [ProfileWithoutEmployeeDto] })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  profilesWithout(
    @CurrentUserId() userId: string,
    @Body() { profileIds }: ProfilesToGiveDto,
  ): Promise<ProfileWithoutEmployeeDto[]> {
    return this.employees.profilesWithout(userId, profileIds);
  }

  @Post('from-profiles')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Give profiles without an employee to new or known employees',
    description:
      'All or none. A new one with the email of an employee is that employee. The employees do not see the profiles, and nobody is invited.',
  })
  @ApiResponse({ status: 200, type: AssignedProfilesDto })
  @ApiResponse({
    status: 400,
    description: 'A profile is named twice, or an employee is not there',
  })
  @ApiResponse({
    status: 403,
    description:
      'The user manages no company, or the new ones are more than it may have',
    type: LimitReachedDto,
  })
  @ApiResponse({
    status: 404,
    description: 'All of the profiles are gone or have an employee by now',
  })
  assignProfiles(
    @CurrentUserId() userId: string,
    @Body() { people }: PeopleOfProfilesDto,
  ): Promise<AssignedProfilesDto> {
    return this.employees.assignProfiles(userId, people);
  }

  // After the routes with a name of their own
  @Get(':id')
  @ApiOperation({ summary: 'An employee of the company' })
  @ApiResponse({ status: 200, type: EmployeeDto })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  @ApiResponse({ status: 404, description: 'No such employee' })
  findOne(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<EmployeeDto> {
    return this.employees.findOne(id, userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Change the name or the email of an employee' })
  @ApiResponse({ status: 200, type: EmployeeDto })
  @ApiResponse({ status: 404, description: 'No such employee' })
  update(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateEmployeeDto,
  ): Promise<EmployeeDto> {
    return this.employees.update(id, userId, dto);
  }

  @Put(':id/manager')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Let an employee work on the profiles of the company',
    description: 'Only the owner decides it. Safe to repeat.',
  })
  @ApiResponse({ status: 204, description: 'The employee is a manager' })
  @ApiResponse({
    status: 403,
    type: LimitReachedDto,
    description:
      'The user is not the owner, or the company has as many managers as it may (`LIMIT_REACHED`)',
  })
  @ApiResponse({ status: 404, description: 'No such employee' })
  @ApiResponse({
    status: 409,
    description: 'The employee has no account, or it is stopped',
  })
  addManager(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.employees.setManager(id, userId, true);
  }

  @Delete(':id/manager')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Take that permission back',
    description:
      'The account stays, and so do the profiles and links they made.',
  })
  @ApiResponse({ status: 204, description: 'The employee is no manager' })
  @ApiResponse({ status: 403, description: 'The user is not the owner' })
  @ApiResponse({ status: 404, description: 'No such employee' })
  removeManager(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.employees.setManager(id, userId, false);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete an employee with all their profiles',
    description: 'It cannot be undone. Links to the profiles close.',
  })
  @ApiResponse({ status: 204, description: 'Deleted' })
  @ApiResponse({ status: 404, description: 'No such employee' })
  @ApiResponse({
    status: 409,
    description:
      'The employee has an account (`EMPLOYEE_HAS_ACCOUNT`): the owner deletes both together',
  })
  remove(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.employees.remove(id, userId);
  }
}
