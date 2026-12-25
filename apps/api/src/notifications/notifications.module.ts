import { Module } from '@nestjs/common';
import { AccessModule } from '../access/access.module';
import { NotificationsController } from './notifications.controller';

@Module({
  imports: [AccessModule],
  controllers: [NotificationsController],
})
export class NotificationsModule {}
