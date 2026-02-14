import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { SecurityService } from '../services/security.service';

/**
 * 速率限制配置
 */
interface RateLimitConfig {
  limit: number; // 允许的最大请求数
  window: number; // 时间窗口（毫秒）
  message?: string; // 自定义错误消息
}

/**
 * 请求记录
 */
interface RequestRecord {
  count: number;
  resetTime: number;
}

// 存储请求记录（生产环境建议使用 Redis）
const requestStore = new Map<string, RequestRecord>();

// 默认配置
const DEFAULT_CONFIG: RateLimitConfig = {
  limit: 100,
  window: 60 * 1000, // 1分钟
  message: '请求过于频繁，请稍后再试',
};

// 敏感接口配置
const SENSITIVE_ROUTES: Record<string, RateLimitConfig> = {
  // Website 认证接口
  '/api/v2/web/auth/login': {
    limit: 5,
    window: 60 * 1000,
    message: '登录尝试过于频繁，请1分钟后重试',
  },
  '/api/v2/web/auth/register': {
    limit: 3,
    window: 60 * 1000,
    message: '注册请求过于频繁，请稍后重试',
  },
  '/api/v2/web/auth/forgot-password': {
    limit: 3,
    window: 300 * 1000,
    message: '密码重置请求过于频繁，请5分钟后重试',
  },
  // Admin 认证接口
  '/api/v2/admin/auth/login': {
    limit: 5,
    window: 60 * 1000,
    message: '登录尝试过于频繁，请1分钟后重试',
  },
  // Website 内容接口
  '/api/v2/web/posts': {
    limit: 10,
    window: 60 * 1000,
    message: '发帖过于频繁，请稍后重试',
  },
  '/api/v2/web/questions': {
    limit: 10,
    window: 60 * 1000,
    message: '提问过于频繁，请稍后重试',
  },
  '/api/v2/web/messages': {
    limit: 20,
    window: 60 * 1000,
    message: '发送消息过于频繁，请稍后重试',
  },
};

/**
 * 速率限制守卫
 * 防止暴力攻击和滥用
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private securityService?: SecurityService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const { method, path } = request;

    // 只对写操作和敏感操作限流
    if (!this.shouldRateLimit(method, path)) {
      return true;
    }

    // 获取客户端标识
    const clientKey = this.getClientKey(request, path);

    // 获取限流配置
    const config = this.getConfig(path);

    // 检查并更新请求记录
    const record = requestStore.get(clientKey);
    const now = Date.now();

    if (record) {
      // 检查是否在时间窗口内
      if (now < record.resetTime) {
        // 在时间窗口内
        if (record.count >= config.limit) {
          // 超过限制，记录安全日志
          if (this.securityService) {
            const ip = this.getClientIP(request);
            const userAgent = request.headers['user-agent'];
            const userId = (request as any).user?.id;
            
            this.securityService.logRateLimitExceeded(
              ip,
              path,
              userAgent,
              userId,
            ).catch(() => {
              // 静默处理错误，不影响请求
            });
          }
          
          // 超过限制
          const retryAfter = Math.ceil((record.resetTime - now) / 1000);
          throw new HttpException(
            {
              statusCode: HttpStatus.TOO_MANY_REQUESTS,
              message: config.message,
              retryAfter,
            },
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
        // 增加计数
        record.count++;
      } else {
        // 时间窗口已过，重置
        record.count = 1;
        record.resetTime = now + config.window;
      }
    } else {
      // 新记录
      requestStore.set(clientKey, {
        count: 1,
        resetTime: now + config.window,
      });
    }

    // 定期清理过期记录
    this.cleanupExpiredRecords();

    return true;
  }

  /**
   * 判断是否需要限流
   */
  private shouldRateLimit(method: string, path: string): boolean {
    // POST, PUT, PATCH, DELETE 需要限流
    const writeMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];
    if (writeMethods.includes(method)) {
      return true;
    }

    // 敏感路径需要限流
    if (SENSITIVE_ROUTES[path]) {
      return true;
    }

    return false;
  }

  /**
   * 获取客户端唯一标识
   */
  private getClientKey(request: Request, path: string): string {
    const ip = this.getClientIP(request);
    const userId = (request as any).user?.id;

    // 用户 ID + 路径（登录用户）或 IP + 路径（未登录用户）
    const identifier = userId || ip;
    return `${identifier}:${path}`;
  }

  /**
   * 获取客户端 IP
   */
  private getClientIP(request: Request): string {
    const forwarded = request.headers['x-forwarded-for'];
    if (typeof forwarded === 'string') {
      return forwarded.split(',')[0].trim();
    }

    const realIP = request.headers['x-real-ip'];
    if (typeof realIP === 'string') {
      return realIP;
    }

    return request.ip || request.socket?.remoteAddress || 'Unknown';
  }

  /**
   * 获取限流配置
   */
  private getConfig(path: string): RateLimitConfig {
    // 检查是否有特定路径配置
    for (const [route, config] of Object.entries(SENSITIVE_ROUTES)) {
      if (path.startsWith(route)) {
        return config;
      }
    }
    return DEFAULT_CONFIG;
  }

  /**
   * 清理过期记录
   */
  private cleanupExpiredRecords(): void {
    const now = Date.now();
    // 每 100 次请求清理一次
    if (Math.random() < 0.01) {
      for (const [key, record] of requestStore.entries()) {
        if (now > record.resetTime + 60000) {
          requestStore.delete(key);
        }
      }
    }
  }
}
