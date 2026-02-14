import { Module, Global } from '@nestjs/common';
import { SecurityService } from './services/security.service';
import { LoggingMiddleware } from './middleware/logging.middleware';
import { BannedUserGuard } from './guards/banned-user.guard';
import { PrismaModule } from '../modules/prisma';

/**
 * 公共模块
 * 提供全局共享的服务
 */
@Global()
@Module({
  imports: [PrismaModule],
  providers: [SecurityService, LoggingMiddleware, BannedUserGuard],
  exports: [SecurityService, LoggingMiddleware, BannedUserGuard],
})
export class CommonModule {}
