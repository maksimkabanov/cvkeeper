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
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { CurrentOrgId } from '../organizations/current-org.decorator';
import { OrgMemberGuard } from '../organizations/org-member.guard';
import { CreateResumeDto, ResumeDto, UpdateResumeDto } from './dto/resume.dto';
import { ResumesService } from './resumes.service';

@ApiTags('resumes')
@ApiBearerAuth()
@ApiParam({
  name: 'orgId',
  type: String,
  description: 'Organization that owns the resumes, from GET /api/orgs',
})
@ApiResponse({
  status: 404,
  description: 'The user is not a member of the organization',
})
@UseGuards(CommonJwtAuthGuard, OrgMemberGuard)
@Controller('api/orgs/:orgId/resumes')
export class ResumesController {
  constructor(private readonly resumes: ResumesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a resume' })
  @ApiResponse({ status: 201, type: ResumeDto })
  @ApiResponse({
    status: 400,
    description: 'Invalid body, or profile data of another organization',
  })
  async create(
    @CurrentOrgId() orgId: string,
    @CurrentUserId() userId: string,
    @Body() dto: CreateResumeDto,
  ) {
    return this.resumes.create(orgId, userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all resumes of the organization' })
  @ApiResponse({ status: 200, type: [ResumeDto] })
  async findAll(@CurrentOrgId() orgId: string) {
    return this.resumes.findAll(orgId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a resume by ID' })
  @ApiResponse({ status: 200, type: ResumeDto })
  @ApiResponse({ status: 404, description: 'Resume not found' })
  async findOne(@CurrentOrgId() orgId: string, @Param('id') id: string) {
    return this.resumes.findOne(id, orgId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a resume by ID' })
  @ApiResponse({ status: 200, type: ResumeDto })
  @ApiResponse({ status: 404, description: 'Resume not found' })
  async update(
    @CurrentOrgId() orgId: string,
    @Param('id') id: string,
    @Body() dto: UpdateResumeDto,
  ) {
    return this.resumes.update(id, orgId, dto);
  }

  @Post(':id/duplicate')
  @ApiOperation({
    summary: 'Duplicate a resume',
    description:
      'Creates a copy in the same organization, titled "<title> (copy)", authored by the current user.',
  })
  @ApiResponse({ status: 201, type: ResumeDto })
  @ApiResponse({ status: 404, description: 'Resume not found' })
  async duplicate(
    @CurrentOrgId() orgId: string,
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ) {
    return this.resumes.duplicate(id, orgId, userId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a resume by ID' })
  @ApiResponse({ status: 200, description: 'Resume deleted' })
  @ApiResponse({ status: 404, description: 'Resume not found' })
  async remove(@CurrentOrgId() orgId: string, @Param('id') id: string) {
    return this.resumes.remove(id, orgId);
  }
}
