import { Module } from '@nestjs/common';
import { CroInfoController } from './cro-info.controller';
import { CroInfoService } from './cro-info.service';
import { PrismaModule } from '../prisma';

@Module({
  imports: [PrismaModule],
  controllers: [CroInfoController],
  providers: [CroInfoService],
  exports: [CroInfoService],
})
export class CroInfoModule {}
