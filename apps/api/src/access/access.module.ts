import { Module } from '@nestjs/common';
import { ProfileAccess } from './profile-access';

@Module({ providers: [ProfileAccess], exports: [ProfileAccess] })
export class AccessModule {}
