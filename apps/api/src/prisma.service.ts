import {
  Injectable,
  OnApplicationShutdown,
  OnModuleInit,
  Logger,
} from '@nestjs/common';
import { PrismaClient } from './generated/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnApplicationShutdown
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    // Swagger generation and builds run without a database: fall back to a
    // placeholder URL that is never connected to (see onModuleInit).
    const connectionString =
      process.env.DATABASE_URL || 'postgresql://noop:noop@localhost:5432/noop';
    super({
      adapter: new PrismaPg(new Pool({ connectionString }), {
        // Or disconnecting leaves the connections of the pool open
        disposeExternalPool: true,
      }),
    });
  }

  async onModuleInit() {
    if (process.env.DATABASE_URL) {
      try {
        await this.$connect();
        this.logger.log('Prisma connected to Database successfully');
      } catch (error) {
        this.logger.error('Failed to connect to Database', error);
      }
    } else {
      this.logger.warn(
        'DATABASE_URL is missing. Skipping Prisma connection (Build/Swagger mode).',
      );
    }
  }

  /** Last: the queues store what they still do in their `onModuleDestroy`. */
  async onApplicationShutdown() {
    if (process.env.DATABASE_URL) {
      await this.$disconnect();
    }
  }
}
