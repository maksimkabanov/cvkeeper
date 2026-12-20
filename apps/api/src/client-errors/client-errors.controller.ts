import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard } from '@repo/common-auth';
import { reportClientError } from '@repo/error-reporting';
import { ClientErrorDto } from './dto/client-error.dto';

/**
 * Passes errors of the browser apps on to the error reports of this service,
 * so a browser needs no DSN of its own. Signed-in users only: the guard also
 * limits how often one of them can call it.
 */
@ApiTags('client-errors')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard)
@Controller('api/client-errors')
export class ClientErrorsController {
  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Report an unexpected error of a browser app',
    description:
      'Sent on only when error reports are on. The message is passed on only when it is known to hold no data of a user.',
  })
  @ApiResponse({ status: 204, description: 'Taken' })
  @ApiResponse({ status: 400, description: 'Invalid report' })
  report(@Body() dto: ClientErrorDto): void {
    const { app, type, message, frames, operation, route, version } = dto;
    reportClientError(
      app,
      { type, message, frames },
      { operation, route, version },
    );
  }
}
