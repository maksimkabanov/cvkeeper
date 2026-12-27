import { Controller, Get, Header } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';

/**
 * For the outside uptime monitor (deploy/README.md, Uptime monitoring): the address people sign in at is reachable
 * through the gateway.
 * Not part of the public API: it tells nothing but that the process answers.
 */
@ApiExcludeController()
@Controller('api/auth/health')
export class HealthController {
  @Get()
  // A monitor must never be shown a stored answer
  @Header('Cache-Control', 'no-store')
  health(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
