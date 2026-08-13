import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { PrismaClient } from '@repo/database';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    // 1. Формируем строку подключения (если нет - берем заглушку)
    const connectionString =
      process.env.DATABASE_URL || 'postgresql://noop:noop@localhost:5432/noop';

    // 2. Инициализируем пул и адаптер
    const pool = new Pool({ connectionString });
    const adapter = new PrismaPg(pool);

    // 3. Единственный вызов super() на корневом уровне конструктора
    super({ adapter });
  }

  async onModuleInit() {
    // Подключаемся только если есть реальный DATABASE_URL
    if (process.env.DATABASE_URL) {
      try {
        await this.$connect();
        this.logger.log('Prisma connected to Database successfully');
      } catch (error) {
        this.logger.error('Failed to connect to Database', error);
      }
    } else {
      this.logger.warn(
        'DATABASE_URL is missing. Skipping Prisma connection (Swagger/Build mode).',
      );
    }
  }

  async onModuleDestroy() {
    if (process.env.DATABASE_URL) {
      await this.$disconnect();
    }
  }
}
