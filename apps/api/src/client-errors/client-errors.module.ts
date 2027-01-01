import { Module } from '@nestjs/common';
import { ClientErrorsController } from './client-errors.controller';
import { SiteErrorsController } from './site-errors.controller';

@Module({ controllers: [ClientErrorsController, SiteErrorsController] })
export class ClientErrorsModule {}
