import { Module } from '@nestjs/common';
import { AccessModule } from '../access/access.module';
import { PeopleController } from './people.controller';
import { PeopleService } from './people.service';

@Module({
  imports: [AccessModule],
  controllers: [PeopleController],
  providers: [PeopleService],
})
export class PeopleModule {}
