import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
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
import {
  LimitReachedDto,
  ServiceLimitReachedDto,
} from '../entitlements/limit-reached';
import {
  ImportedResumeDto,
  ResumeFileDto,
  ResumeFileProblemDto,
} from '../resume-import/dto/resume-import.dto';
import { RESUME_FILE_MAX_BYTES } from '../resume-import/resume-import.service';
import {
  ConfirmedUploadDto,
  ConfirmUploadDto,
  UploadListDto,
} from './uploads.dto';
import { UploadsService } from './uploads.service';

@ApiTags('Resume uploads')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard, CompaniesGuard)
@Controller('api/company/uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  @Get()
  @ApiOperation({
    summary: 'The uploaded resume files that wait for a decision',
  })
  @ApiResponse({ status: 200, type: UploadListDto })
  @ApiResponse({ status: 403, description: 'The user manages no company' })
  list(@CurrentAccount() account: Account): Promise<UploadListDto> {
    return this.uploads.list(account);
  }

  @Post()
  @HttpCode(202)
  @UseInterceptors(
    FileInterceptor('file', {
      // Kept in memory: without `dest` multer writes nothing to disk
      limits: { fileSize: RESUME_FILE_MAX_BYTES, files: 1, fields: 0 },
      // Browsers send the file name in UTF-8
      defParamCharset: 'utf8',
    }),
  )
  @ApiOperation({
    summary:
      'Upload one of the resume files, a PDF, DOCX or JSON Resume document',
    description: 'Many files are many requests, so none stops the others.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: ResumeFileDto })
  @ApiResponse({ status: 202, description: 'Accepted: it is in the list now' })
  @ApiResponse({ status: 400, description: 'Not one file in `file`' })
  @ApiResponse({
    status: 403,
    description: 'The user manages no company, or a limit of it is reached',
    type: LimitReachedDto,
  })
  @ApiResponse({
    status: 409,
    description: 'The files in the list take all the room (`UPLOADS_FULL`)',
  })
  @ApiResponse({ status: 413, description: 'The file is too large' })
  @ApiResponse({
    status: 422,
    description: 'Neither a PDF nor a DOCX or JSON document',
    type: ResumeFileProblemDto,
  })
  @ApiResponse({
    status: 503,
    description:
      'Switched off, no room, or the files of the day are read (`SERVICE_LIMIT_REACHED`)',
    type: ServiceLimitReachedDto,
  })
  add(
    @CurrentAccount() account: Account,
    @UploadedFile() file?: { buffer: Buffer; originalname: string },
  ): Promise<void> {
    if (!file) throw new BadRequestException('file is required');
    return this.uploads.add(account, file);
  }

  @Get(':id')
  @ApiOperation({ summary: 'What was read from a file' })
  @ApiResponse({ status: 200, type: ImportedResumeDto })
  @ApiResponse({ status: 404, description: 'No file with this id is read' })
  draft(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<ImportedResumeDto> {
    return this.uploads.draft(userId, id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Leave a file out, with what was read from it' })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 404, description: 'No file with this id' })
  @ApiResponse({ status: 409, description: 'It is being read (`BEING_READ`)' })
  remove(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.uploads.remove(userId, id);
  }

  @Post(':id/profile')
  @ApiOperation({
    summary: 'Make a profile of an employee from a file that is read',
  })
  @ApiResponse({ status: 201, type: ConfirmedUploadDto })
  @ApiResponse({
    status: 403,
    description: 'A limit of the company is reached',
    type: LimitReachedDto,
  })
  @ApiResponse({
    status: 404,
    description: 'No file with this id is read, or somebody has decided on it',
  })
  @ApiResponse({
    status: 409,
    description: 'The profile to replace has changed (`VERSION_CHANGED`)',
  })
  confirm(
    @CurrentAccount() account: Account,
    @Param('id') id: string,
    @Body() dto: ConfirmUploadDto,
  ): Promise<ConfirmedUploadDto> {
    return this.uploads.confirm(account, id, dto);
  }
}
