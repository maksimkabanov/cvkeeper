import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './app.controller';
import { AuthService } from './app.service';
import { PrismaService } from './prisma.service';
import { CommonAuthModule } from '@repo/common-auth';

@Module({
  imports: [JwtModule.register({}), CommonAuthModule],
  controllers: [AuthController],
  providers: [AuthService, PrismaService],
  exports: [AuthService],
})
export class AppModule {}
