import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { PhotosController } from './photos.controller';
import { UnusedPhotos } from './unused-photos';

@Module({
  imports: [UsersModule],
  controllers: [PhotosController],
  providers: [UnusedPhotos],
})
export class PhotosModule {}
