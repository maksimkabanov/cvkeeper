import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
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
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import {
  AddSkillsDto,
  CreateSkillGroupDto,
  SkillListDto,
  UpdateSkillDto,
  UpdateSkillGroupDto,
} from './skills.dto';
import { SkillsService } from './skills.service';

/** Every change answers with the whole list, as it may touch several groups. */
@ApiTags('skills')
@ApiBearerAuth()
@ApiResponse({ status: 403, description: 'An account of a company' })
@UseGuards(CommonJwtAuthGuard)
@Controller('api/skills')
export class SkillsController {
  constructor(private readonly skills: SkillsService) {}

  @Get()
  @ApiOperation({
    summary: 'The skills of the user with their levels and groups',
    description:
      'Skills the profiles and the history of the person name are added by themselves; those taken off the list are not.',
  })
  @ApiResponse({ status: 200, type: SkillListDto })
  find(@CurrentUserId() userId: string): Promise<SkillListDto> {
    return this.skills.find(userId);
  }

  @Post()
  @ApiOperation({ summary: 'Add skills, also to a group' })
  @ApiResponse({ status: 201, type: SkillListDto })
  add(
    @CurrentUserId() userId: string,
    @Body() dto: AddSkillsDto,
  ): Promise<SkillListDto> {
    return this.skills.add(userId, dto);
  }

  @Post('groups')
  @ApiOperation({ summary: 'Add an empty group' })
  @ApiResponse({ status: 201, type: SkillListDto })
  @ApiResponse({ status: 409, description: 'SKILL_GROUP_EXISTS' })
  addGroup(
    @CurrentUserId() userId: string,
    @Body() { name }: CreateSkillGroupDto,
  ): Promise<SkillListDto> {
    return this.skills.addGroup(userId, name);
  }

  @Patch('groups/:id')
  @ApiOperation({ summary: 'Rename a group or change what is in it' })
  @ApiResponse({ status: 200, type: SkillListDto })
  @ApiResponse({ status: 404, description: 'No such group' })
  @ApiResponse({ status: 409, description: 'SKILL_GROUP_EXISTS' })
  updateGroup(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateSkillGroupDto,
  ): Promise<SkillListDto> {
    return this.skills.updateGroup(userId, id, dto);
  }

  @Delete('groups/:id')
  @ApiOperation({ summary: 'Delete a group; its skills stay in the list' })
  @ApiResponse({ status: 200, type: SkillListDto })
  @ApiResponse({ status: 404, description: 'No such group' })
  removeGroup(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<SkillListDto> {
    return this.skills.removeGroup(userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Rename a skill or set its level' })
  @ApiResponse({ status: 200, type: SkillListDto })
  @ApiResponse({ status: 404, description: 'No such skill' })
  @ApiResponse({ status: 409, description: 'SKILL_EXISTS' })
  update(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateSkillDto,
  ): Promise<SkillListDto> {
    return this.skills.update(userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Take a skill off the list; resumes keep it' })
  @ApiResponse({ status: 200, type: SkillListDto })
  @ApiResponse({ status: 404, description: 'No such skill' })
  remove(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<SkillListDto> {
    return this.skills.remove(userId, id);
  }
}
