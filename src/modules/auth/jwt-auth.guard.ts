import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    if (err || !user) {
      // 记录详细的错误信息用于调试
      if (info) {
        console.error('JWT验证失败:', {
          name: info.name,
          message: info.message,
          expiredAt: info.expiredAt,
        });
      }
      throw (
        err ||
        new UnauthorizedException(info?.message || '未授权访问，请先登录')
      );
    }
    return user;
  }
}
