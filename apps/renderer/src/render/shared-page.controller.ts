import {
  Body,
  Controller,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { RendererKeyGuard } from '../renderer-key.guard';
import { RenderRequestDto } from './dto/render-request.dto';
import { RenderService } from './render.service';

/**
 * The page of a resume shared by a link. Its reader may have no account, so
 * `api` checks who may see it and asks for the page with `RENDERER_KEY`.
 */
@ApiExcludeController()
@UseGuards(RendererKeyGuard)
@Controller('api/render')
export class SharedPageController {
  constructor(private readonly renderer: RenderService) {}

  @Post('shared')
  @HttpCode(HttpStatus.OK)
  @Header('Content-Type', 'text/html; charset=utf-8')
  shared(@Body() request: RenderRequestDto): string {
    return this.renderer.renderShared(request);
  }
}
