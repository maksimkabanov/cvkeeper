import { Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Response } from 'express';
import { existsSync } from 'node:fs';
import { fontFilePath } from './fonts';

/**
 * Font files of rendered pages, public and cached for a day. The preview
 * runs in a sandboxed iframe with an opaque origin, so its font requests are
 * cross-origin and need CORS.
 */
@ApiExcludeController()
@Controller('api/render/fonts')
export class FontsController {
  @Get(':family/:file')
  font(
    @Param('family') family: string,
    @Param('file') file: string,
    @Res() res: Response,
  ): void {
    const path = fontFilePath(family, file);
    if (path === null || !existsSync(path)) {
      throw new NotFoundException();
    }
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.type(file.endsWith('.woff2') ? 'font/woff2' : 'font/woff');
    // pnpm keeps packages under node_modules/.pnpm, a dot folder.
    res.sendFile(path, { dotfiles: 'allow' });
  }
}
