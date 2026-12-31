import {
  Controller,
  Get,
  Param,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProduces,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import type { Response } from 'express';
import { PrismaService } from '../prisma.service';
import { photoFor } from './stored-photos';

@ApiTags('photos')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/photos')
export class PhotosController {
  constructor(private readonly prisma: PrismaService) {}

  @Get(':id')
  @ApiOperation({ summary: 'Get a photo of the user or of their company' })
  @ApiProduces('image/png', 'image/jpeg')
  @ApiResponse({
    status: 200,
    description: 'The photo',
    schema: { type: 'string', format: 'binary' },
  })
  @ApiResponse({ status: 404, description: 'No such photo' })
  async find(
    @CurrentUserId() userId: string,
    @Param('id') id: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const { type, data } = await photoFor(this.prisma, userId, id);
    // Another photo has another address. Set only now: a failure must not be kept
    response.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
    return new StreamableFile(data, { type });
  }
}
