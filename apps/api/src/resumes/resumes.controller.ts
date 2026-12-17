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
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { PageQueryDto } from '../pagination/pagination';
import {
  CreateResumeDto,
  ResumeDto,
  ResumePageDto,
  UpdateResumeDto,
} from './dto/resume.dto';
import { ResumesService } from './resumes.service';

@ApiTags('resumes')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/resumes')
export class ResumesController {
  constructor(private readonly resumes: ResumesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a resume' })
  @ApiResponse({ status: 201, type: ResumeDto })
  @ApiResponse({
    status: 400,
    description: 'Invalid body, or profile data of another user',
  })
  async create(@CurrentUserId() userId: string, @Body() dto: CreateResumeDto) {
    return this.resumes.create(userId, dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List resumes of the user, newest first',
    description:
      'Paged by cursor. Items are summaries: GET /:id for the whole resume.',
  })
  @ApiResponse({ status: 200, type: ResumePageDto })
  @ApiResponse({ status: 400, description: 'Invalid limit or cursor' })
  async findPage(
    @CurrentUserId() userId: string,
    @Query() query: PageQueryDto,
  ): Promise<ResumePageDto> {
    return this.resumes.findPage(userId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a resume by ID' })
  @ApiResponse({ status: 200, type: ResumeDto })
  @ApiResponse({ status: 404, description: 'Resume not found' })
  async findOne(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.resumes.findOne(id, userId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a resume by ID' })
  @ApiResponse({ status: 200, type: ResumeDto })
  @ApiResponse({ status: 404, description: 'Resume not found' })
  async update(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateResumeDto,
  ) {
    return this.resumes.update(id, userId, dto);
  }

  @Post(':id/duplicate')
  @ApiOperation({
    summary: 'Duplicate a resume',
    description: 'Creates a copy titled "<title> (copy)".',
  })
  @ApiResponse({ status: 201, type: ResumeDto })
  @ApiResponse({ status: 404, description: 'Resume not found' })
  async duplicate(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.resumes.duplicate(id, userId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a resume by ID' })
  @ApiResponse({ status: 200, description: 'Resume deleted' })
  @ApiResponse({ status: 404, description: 'Resume not found' })
  async remove(@CurrentUserId() userId: string, @Param('id') id: string) {
    return this.resumes.remove(id, userId);
  }
}
