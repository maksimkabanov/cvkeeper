import { Module } from '@nestjs/common';
import { RenderModule } from '../render/render.module';
import { PrintBrowser } from './print-browser';
import { PrintController } from './print.controller';
import { PrintService } from './print.service';

@Module({
  imports: [RenderModule],
  controllers: [PrintController],
  providers: [PrintBrowser, PrintService],
})
export class PrintModule {}
