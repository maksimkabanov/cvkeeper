import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { RendererKeyGuard } from '../renderer-key.guard';
import { RenderRequestDto } from '../render/dto/render-request.dto';
import { CardService } from './card.service';

/** The picture of a shared resume for link previews; only `api` asks for it. */
@ApiExcludeController()
@UseGuards(RendererKeyGuard)
@Controller('api/render')
export class CardController {
  constructor(private readonly cards: CardService) {}

  @Post('card')
  @HttpCode(HttpStatus.OK)
  async card(@Body() request: RenderRequestDto): Promise<StreamableFile> {
    const picture = await this.cards.draw(request);
    return new StreamableFile(picture, {
      type: 'image/jpeg',
      length: picture.length,
    });
  }
}
