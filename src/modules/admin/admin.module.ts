import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { PrismaModule } from '../prisma';
import { RoleModule } from '../role/role.module';
import { MenuModule } from '../menu/menu.module';
import { InstitutionsModule } from '../institutions/institutions.module';
import { EmailModule } from '../email/email.module';

@Module({
  imports: [PrismaModule, RoleModule, MenuModule, InstitutionsModule, EmailModule],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
