import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/** One PrismaService (and one connection pool) shared by every module. */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
