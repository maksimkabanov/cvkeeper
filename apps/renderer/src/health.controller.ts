import { Controller, Get, Header } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';

/**
 * Liveness probe of the container healthcheck (deploy/docker-compose.yml, `/health`) and of the outside uptime
 * monitor (deploy/README.md, Uptime monitoring), which reaches it through the gateway at `/api/render/health`.
 * Not part of the public API: it tells nothing but that the process answers.
 */
@ApiExcludeController()
@Controller(['health', 'api/render/health'])
export class HealthController {
  @Get()
  // A monitor must never be shown a stored answer
  @Header('Cache-Control', 'no-store')
  health(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
