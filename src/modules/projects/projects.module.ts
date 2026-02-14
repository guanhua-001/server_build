import { Module, forwardRef } from '@nestjs/common';
import { ProjectsController } from './projects.controller';
import { ProjectsAdminController } from './projects-admin.controller';
import { ProjectsService } from './projects.service';
import { PrismaModule } from '../prisma';
import { InstitutionsModule } from '../institutions/institutions.module';

@Module({
  imports: [
    PrismaModule,
    forwardRef(() => InstitutionsModule),
  ],
  controllers: [ProjectsController, ProjectsAdminController],
  providers: [ProjectsService],
  exports: [ProjectsService],
})
export class ProjectsModule {}

