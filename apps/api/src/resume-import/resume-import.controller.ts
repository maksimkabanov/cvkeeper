import {
  BadRequestException,
  Controller,
  Get,
  HttpCode,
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
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { LimitReachedDto } from '../entitlements/limit-reached';
import {
  ImportedResumeDto,
  ResumeFileDto,
  ResumeFileProblemDto,
  ResumeImportStatusDto,
} from './dto/resume-import.dto';
import {
  RESUME_FILE_MAX_BYTES,
  ResumeImportService,
} from './resume-import.service';

@ApiTags('Resume import')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/resume-import')
export class ResumeImportController {
  constructor(private readonly resumeImport: ResumeImportService) {}

  @Get()
  @ApiOperation({ summary: 'Whether the user may read a resume file now' })
  @ApiResponse({ status: 200, type: ResumeImportStatusDto })
  status(@CurrentUserId() userId: string): Promise<ResumeImportStatusDto> {
    return this.resumeImport.status(userId);
  }

  @Post()
  @HttpCode(200)
  @UseInterceptors(
    FileInterceptor('file', {
      // Kept in memory: without `dest` multer writes nothing to disk
      limits: { fileSize: RESUME_FILE_MAX_BYTES, files: 1, fields: 0 },
    }),
  )
  @ApiOperation({ summary: 'Read a resume from a PDF into a draft' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: ResumeFileDto })
  @ApiResponse({ status: 200, type: ImportedResumeDto })
  @ApiResponse({ status: 400, description: 'Not one file in `file`' })
  @ApiResponse({
    status: 403,
    description: 'A limit of the account is reached',
    type: LimitReachedDto,
  })
  @ApiResponse({ status: 413, description: 'The file is too large' })
  @ApiResponse({
    status: 422,
    description: 'The file cannot be read as a resume',
    type: ResumeFileProblemDto,
  })
  @ApiResponse({
    status: 503,
    description: 'Switched off, busy, or the model does not answer',
  })
  read(
    @CurrentUserId() userId: string,
    @UploadedFile() file?: { buffer: Buffer },
  ): Promise<ImportedResumeDto> {
    if (!file) throw new BadRequestException('file is required');
    return this.resumeImport.read(userId, file.buffer);
  }
}
