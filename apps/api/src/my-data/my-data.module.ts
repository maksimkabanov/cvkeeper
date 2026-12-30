import { Module } from '@nestjs/common';
import { AccessModule } from '../access/access.module';
import { MyDataController } from './my-data.controller';
import { MyDataService } from './my-data.service';

@Module({
  imports: [AccessModule],
  controllers: [MyDataController],
  providers: [MyDataService],
})
export class MyDataModule {}
