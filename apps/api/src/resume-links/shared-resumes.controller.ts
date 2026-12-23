import { Controller, Get, Header, Param, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUserId } from '@repo/common-auth';
import { SharedResumeDto } from './dto/resume-link.dto';
import { OptionalJwtGuard } from './optional-jwt.guard';
import { SharedResumesService } from './shared-resumes.service';

/** The only route of `api` that takes requests without an account. */
@ApiTags('shared-resumes')
@UseGuards(ThrottlerGuard, OptionalJwtGuard)
@Controller('api/shared-resumes')
export class SharedResumesController {
  constructor(private readonly resumes: SharedResumesService) {}

  @Get(':code')
  // Whoever closes a link must be sure that no copy goes on showing it
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'The page of a resume shared by a link' })
  @ApiResponse({ status: 200, type: SharedResumeDto })
  @ApiResponse({ status: 401, description: 'Open to signed-in users only' })
  @ApiResponse({ status: 404, description: 'No such link, or it is closed' })
  @ApiResponse({ status: 429, description: 'Too many requests from this IP' })
  @ApiResponse({ status: 503, description: 'The page cannot be made now' })
  async page(
    @Param('code') code: string,
    @CurrentUserId() readerId: string | undefined,
  ): Promise<SharedResumeDto> {
    return { html: await this.resumes.page(code, readerId) };
  }
}
