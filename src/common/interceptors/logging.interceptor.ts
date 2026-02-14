import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Request } from 'express';

/**
 * 日志拦截器
 * 用于记录请求和响应的详细信息
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('API');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const { method, url, body, headers } = request;

    const now = Date.now();
    const requestId = this.generateRequestId();
    const userAgent = headers['user-agent'] || 'Unknown';
    const ip = this.getClientIP(request);

    // 记录请求开始
    this.logger.log(
      `[${requestId}] ➡️ ${method} ${url} - IP: ${ip} - UA: ${this.truncate(userAgent, 50)}`,
    );

    return next.handle().pipe(
      tap((data) => {
        // 记录请求成功
        const duration = Date.now() - now;
        const response = context.switchToHttp().getResponse();
        this.logger.log(
          `[${requestId}] ⬅️ ${method} ${url} - ${response.statusCode} - ${duration}ms`,
        );
      }),
      catchError((error) => {
        // 记录请求失败
        const duration = Date.now() - now;
        this.logger.error(
          `[${requestId}] ❌ ${method} ${url} - ${error.status || 500} - ${duration}ms - ${error.message}`,
        );
        throw error;
      }),
    );
  }

  /**
   * 生成唯一请求 ID
   */
  private generateRequestId(): string {
    return Math.random().toString(36).substring(2, 10).toUpperCase();
  }

  /**
   * 获取客户端真实 IP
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
   * 截断字符串
   */
  private truncate(str: string, maxLength: number): string {
    if (str.length <= maxLength) return str;
    return str.substring(0, maxLength) + '...';
  }
}
