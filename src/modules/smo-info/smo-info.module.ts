import { Module } from '@nestjs/common';
import { SmoInfoController } from './smo-info.controller';
import { SmoInfoService } from './smo-info.service';
import { PrismaModule } from '../prisma';

@Module({
  imports: [PrismaModule],
  controllers: [SmoInfoController],
  providers: [SmoInfoService],
  exports: [SmoInfoService],
})
export class SmoInfoModule {}

