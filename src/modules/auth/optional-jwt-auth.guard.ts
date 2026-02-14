import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * 可选的 JWT 认证守卫
 * 
 * 与 JwtAuthGuard 的区别：
 * - JwtAuthGuard: 强制要求认证，无 token 或 token 无效都会抛出 401
 * - OptionalJwtAuthGuard: 可选认证，有 token 就验证，无 token 则跳过
 * 
 * 使用场景：
 * - 公开接口，但需要验证 token 有效性（如果携带了的话）
 * - 确保被删除/封禁的用户的 token 立即失效
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    // 如果有错误（token 过期、签名无效、用户不存在等），抛出异常
    // 这会触发前端清除 token
    if (err) {
      throw err;
    }

    // 如果没有 user 但有 info（例如没有提供 token），则允许继续
    // 这使得守卫成为"可选的"
    if (!user && info) {
      // 没有 token 或 token 格式错误但不是严重错误，允许匿名访问
      return null;
    }

    // 如果 token 有效但用户不存在（已被删除/封禁），会在 JwtStrategy 中抛出异常
    // 返回 user 表示认证成功（或无需认证）
    return user;
  }

  // 重写 canActivate 以捕获异常
  canActivate(context: ExecutionContext) {
    // 获取请求对象
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    // 如果没有 Authorization header，直接放行（可选认证）
    if (!authHeader) {
      return true;
    }

    // 如果有 Authorization header，调用父类的验证逻辑
    // 这会验证 token 并在 JwtStrategy.validate() 中检查用户状态
    return super.canActivate(context);
  }
}

