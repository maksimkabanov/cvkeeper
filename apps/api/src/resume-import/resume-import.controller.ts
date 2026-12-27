import {
  BadRequestException,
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
import {
  LimitReachedDto,
  ServiceLimitReachedDto,
} from '../entitlements/limit-reached';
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
  @ApiOperation({
    summary: 'Whether the user may read a file, and how the last one goes',
  })
  @ApiResponse({ status: 200, type: ResumeImportStatusDto })
  status(@CurrentAccount() account: Account): Promise<ResumeImportStatusDto> {
    return this.resumeImport.status(account);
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
    summary: 'Put a PDF or DOCX file into the queue of files to read',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: ResumeFileDto })
  @ApiResponse({
    status: 202,
    description: 'Accepted: ask for the status until `job` is over',
    type: ResumeImportStatusDto,
  })
  @ApiResponse({ status: 400, description: 'Not one file in `file`' })
  @ApiResponse({
    status: 403,
    description: 'A limit of the account is reached',
    type: LimitReachedDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Another file of the user is being read, or its draft waits',
  })
  @ApiResponse({ status: 413, description: 'The file is too large' })
  @ApiResponse({
    status: 422,
    description: 'The file is neither a PDF nor a DOCX document',
    type: ResumeFileProblemDto,
  })
  @ApiResponse({
    status: 503,
    description:
      'Switched off, or the files of the day are read (`SERVICE_LIMIT_REACHED`)',
    type: ServiceLimitReachedDto,
  })
  add(
    @CurrentAccount() account: Account,
    @UploadedFile() file?: { buffer: Buffer; originalname: string },
  ): Promise<ResumeImportStatusDto> {
    if (!file) throw new BadRequestException('file is required');
    return this.resumeImport.add(account, file);
  }

  @Get(':id')
  @ApiOperation({ summary: 'The draft that was read from a file' })
  @ApiResponse({ status: 200, type: ImportedResumeDto })
  @ApiResponse({ status: 404, description: 'No draft with this id' })
  result(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<ImportedResumeDto> {
    return this.resumeImport.result(userId, id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Forget a reading that is over, with its draft' })
  @ApiResponse({ status: 204 })
  @ApiResponse({ status: 404, description: 'No finished reading with this id' })
  dismiss(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.resumeImport.dismiss(userId, id);
  }
}
