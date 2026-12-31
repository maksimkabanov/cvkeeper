import {
  Body,
  Controller,
  Get,
  Param,
  Post,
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
import { UsersService } from '../users/users.service';
import { AddPhotoDto, PhotoAddressDto } from './photos.dto';
import { addPhoto, photoFor } from './stored-photos';

@ApiTags('photos')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/photos')
export class PhotosController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Store a photo for resumes',
    description: 'One that no resume uses is deleted after a week.',
  })
  @ApiResponse({ status: 201, type: PhotoAddressDto })
  @ApiResponse({ status: 429, description: 'Too many photos in a day' })
  add(
    @CurrentUserId() userId: string,
    @Body() { image }: AddPhotoDto,
  ): Promise<PhotoAddressDto> {
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      return { url: await addPhoto(tx, userId, image) };
    });
  }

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
