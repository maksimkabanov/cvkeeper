import {
  Controller,
  Get,
  Header,
  Param,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUserId } from '@repo/common-auth';
import type { Response } from 'express';
import { SharedResumeDto, SharedResumeQueryDto } from './dto/resume-link.dto';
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
  @ApiOperation({
    summary: 'The page of a resume shared by a link',
    description:
      'With a `ticket` it answers within 15 seconds, with the page or with ' +
      'the time left. Without one it waits for the page up to 40 seconds.',
  })
  @ApiResponse({ status: 200, type: SharedResumeDto })
  @ApiResponse({ status: 401, description: 'Open to signed-in users only' })
  @ApiResponse({ status: 404, description: 'No such link, or it is closed' })
  @ApiResponse({ status: 429, description: 'Too many requests from this IP' })
  @ApiResponse({ status: 503, description: 'The page cannot be made now' })
  page(
    @Param('code') code: string,
    @Query() { ticket }: SharedResumeQueryDto,
    @CurrentUserId() readerId: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SharedResumeDto> {
    // Also after the answer, when nobody listens any more
    const gone = new AbortController();
    response.once('close', () => gone.abort());
    // The reader may have left while the guards ran
    if (response.destroyed) gone.abort();
    return this.resumes.page(code, readerId, { ticket, signal: gone.signal });
  }
}
