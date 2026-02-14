import { Module } from '@nestjs/common';
import { DockingController } from './docking.controller';
import { DockingService } from './docking.service';
import { PrismaModule } from '../prisma';
import { EmailModule } from '../email/email.module';

@Module({
  imports: [PrismaModule, EmailModule],
  controllers: [DockingController],
  providers: [DockingService],
  exports: [DockingService],
})
export class DockingModule {}

