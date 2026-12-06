import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { PrismaClient } from './generated/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    // 1. Берем строку подключения из env или ставим безопасный fallback для CI/Swagger/Build
    const connectionString =
      process.env.DATABASE_URL || 'postgresql://noop:noop@localhost:5432/noop';

    // 2. Инициализируем пул соединений node-postgres и адаптер Prisma 7
    const pool = new Pool({ connectionString });
    const adapter = new PrismaPg(pool);

    // 3. Передаем адаптер в конструктор родительского класса PrismaClient
    super({ adapter });
  }

  async onModuleInit() {
    // Подключаемся только при реальном наличии DATABASE_URL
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

  async onModuleDestroy() {
    if (process.env.DATABASE_URL) {
      await this.$disconnect();
    }
  }
}
