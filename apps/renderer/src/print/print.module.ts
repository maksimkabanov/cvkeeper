import { Module } from '@nestjs/common';
import { RenderModule } from '../render/render.module';
import { CardController } from './card.controller';
import { CardService } from './card.service';
import { PrintBrowser } from './print-browser';
import { PrintController } from './print.controller';
import { PrintService } from './print.service';

@Module({
  imports: [RenderModule],
  controllers: [PrintController, CardController],
  providers: [PrintBrowser, PrintService, CardService],
})
export class PrintModule {}
