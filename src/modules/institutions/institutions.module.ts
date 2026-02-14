import { Module } from '@nestjs/common';
import { InstitutionsService } from './institutions.service';
import { InstitutionsController } from './institutions.controller';
import { WebInstitutionsController } from './web-institutions.controller';
import { InstitutionsAdminController } from './institutions-admin.controller';

@Module({
  controllers: [InstitutionsController, WebInstitutionsController, InstitutionsAdminController],
  providers: [InstitutionsService],
  exports: [InstitutionsService],
})
export class InstitutionsModule {}
