import {
  Controller,
  Get,
  Header,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { PrismaService } from '../prisma.service';

/**
 * Readiness check for the outside uptime monitor (deploy/README.md, Uptime
 * monitoring): reachable through the gateway and answers 200 only when the
 * database answers too. It tells nothing about data. The container healthcheck
 * keeps using `GET /`, which does not ask the database, so a database outage
 * does not stop deploys.
 */
@ApiExcludeController()
@Controller('api/health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly prisma: PrismaService) {}

  @Get()
  // A monitor must never be shown a stored answer
  @Header('Cache-Control', 'no-store')
  async health(): Promise<{ status: 'ok' }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      this.logger.error('Database check failed', error);
      // 503 is not sent to Sentry (useErrorReports): the monitor reports it
      throw new ServiceUnavailableException();
    }
    return { status: 'ok' };
  }
}
