import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { CompaniesGuard } from '../companies/companies.guard';
import {
  EmployeeSkillsDto,
  ProposeSkillDto,
  SetEmployeeSkillDto,
  SkillProposalsDto,
} from './employee-skills.dto';
import { EmployeeSkillsService } from './employee-skills.service';

/** Names of skills are in the body: "C#" and "CI/CD" do not belong into an address. */
@ApiTags('employee-skills')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard, CompaniesGuard)
@Controller('api/company')
export class EmployeeSkillsController {
  constructor(private readonly skills: EmployeeSkillsService) {}

  @Get('my-skills')
  @ApiOperation({
    summary: 'The skills of the user as an employee',
    description:
      'Those the profiles shared with them name, and their proposals.',
  })
  @ApiResponse({ status: 200, type: EmployeeSkillsDto })
  @ApiResponse({ status: 403, description: 'The user is no employee' })
  findOwn(@CurrentUserId() userId: string): Promise<EmployeeSkillsDto> {
    return this.skills.findOwn(userId);
  }

  @Put('my-skills')
  @ApiOperation({
    summary: 'Propose a level of a skill, or take the proposal back',
    description: 'It counts once a manager has approved it.',
  })
  @ApiResponse({ status: 200, type: EmployeeSkillsDto })
  @ApiResponse({ status: 400, description: 'No profile of theirs names it' })
  @ApiResponse({ status: 403, description: 'The user is no employee' })
  propose(
    @CurrentUserId() userId: string,
    @Body() dto: ProposeSkillDto,
  ): Promise<EmployeeSkillsDto> {
    return this.skills.propose(userId, dto);
  }

  @Get('skill-proposals')
  @ApiOperation({ summary: 'Employees whose levels wait for a manager' })
  @ApiResponse({ status: 200, type: [SkillProposalsDto] })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  proposals(@CurrentUserId() userId: string): Promise<SkillProposalsDto[]> {
    return this.skills.proposals(userId);
  }

  @Get('employees/:id/skills')
  @ApiOperation({ summary: 'The skills of an employee with their levels' })
  @ApiResponse({ status: 200, type: EmployeeSkillsDto })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  @ApiResponse({ status: 404, description: 'No such employee' })
  find(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<EmployeeSkillsDto> {
    return this.skills.find(userId, id);
  }

  @Put('employees/:id/skills')
  @ApiOperation({
    summary: 'Set the level of one skill, or take it away',
    description:
      'Also decides on the level the employee proposes. No resume, link or offer shows it.',
  })
  @ApiResponse({ status: 200, type: EmployeeSkillsDto })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  @ApiResponse({ status: 404, description: 'No such employee' })
  @ApiResponse({
    status: 409,
    description: 'The proposal is another one by now (`SKILL_CHANGED`)',
  })
  set(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: SetEmployeeSkillDto,
  ): Promise<EmployeeSkillsDto> {
    return this.skills.set(userId, id, dto);
  }
}
