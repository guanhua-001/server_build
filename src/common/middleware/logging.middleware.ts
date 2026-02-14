import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { PrismaService } from '../../modules/prisma/prisma.service';

/**
 * 全局日志中间件
 * 记录所有请求的 IP、时间、操作内容、User-Agent
 */
@Injectable()
export class LoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  constructor(private readonly prisma: PrismaService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    const startTime = Date.now();
    const { method, originalUrl, body, query, params } = req;

    // 获取真实 IP（支持代理）
    const ip = this.getClientIP(req);

    // 获取 User-Agent
    const userAgent = req.headers['user-agent'] || 'Unknown';

    // 获取用户 ID（如果已登录）
    // 支持普通用户和管理员用户
    const user = (req as any).user;
    const userId = user?.id || null;
    
    // 调试日志：检查用户信息是否正确获取
    if (user && !userId) {
      this.logger.warn(`User object found but no id: ${JSON.stringify(user)}`);
    }

    // 请求时间
    const requestTime = new Date();

    // 记录请求日志
    this.logger.log(
      `[${method}] ${originalUrl} - IP: ${ip} - UA: ${userAgent.substring(0, 50)}...`,
    );

    // 监听响应结束事件
    res.on('finish', async () => {
      const duration = Date.now() - startTime;
      const statusCode = res.statusCode;

      // 从请求对象获取错误信息（由异常过滤器设置）
      const errorInfo = (req as any).errorInfo;
      const errorMessage = errorInfo 
        ? this.sanitizeErrorMessage(errorInfo.message, errorInfo.stack, errorInfo.code)
        : statusCode >= 400 
          ? `HTTP ${statusCode} Error` 
          : undefined;

      // 记录响应日志（包括错误信息）
      if (statusCode >= 400) {
        this.logger.warn(
          `[${method}] ${originalUrl} - ${statusCode} - ${duration}ms - IP: ${ip}${errorMessage ? ` - Error: ${errorMessage.substring(0, 100)}` : ''}`,
        );
      } else {
        this.logger.log(
          `[${method}] ${originalUrl} - ${statusCode} - ${duration}ms - IP: ${ip}`,
        );
      }

      // 记录详细的审计日志到控制台和数据库
      // 确保记录所有请求，包括失败的请求（特别是状态码 >= 400 的请求）
      if (this.shouldLogToDatabase(method, originalUrl)) {
        // 在响应完成时重新获取用户ID
        const finalUser = (req as any).user;
        const finalUserId = finalUser?.id || userId || null;

        // 如果状态码 >= 400，确保有错误信息
        // 优先使用异常过滤器设置的 errorInfo，如果没有则尝试从响应中获取
        let finalErrorMessage = errorMessage;
        if (statusCode >= 400 && !finalErrorMessage) {
          // 尝试从响应中获取错误信息
          const responseBody = (res as any).body || (res as any).locals?.error;
          if (responseBody) {
            try {
              const errorObj = typeof responseBody === 'string' 
                ? JSON.parse(responseBody) 
                : responseBody;
              if (errorObj?.msg || errorObj?.message) {
                finalErrorMessage = errorObj.msg || errorObj.message;
              }
            } catch {
              // 忽略解析错误
            }
          }
          // 如果还是没有错误信息，使用默认格式
          if (!finalErrorMessage) {
            finalErrorMessage = `HTTP ${statusCode} ${this.getStatusText(statusCode)}`;
          }
        }

        const requestId = this.generateRequestId();
        const auditLog = {
          requestId,
          ip,
          userAgent: userAgent.substring(0, 200),
          userId: finalUserId,
          method,
          path: originalUrl,
          query: JSON.stringify(query),
          params: JSON.stringify(params),
          body: this.sanitizeBody(body),
          statusCode,
          duration,
          errorMessage: finalErrorMessage ? finalErrorMessage.substring(0, 2000) : undefined,
          requestTime: requestTime.toISOString(),
        };

        // 输出审计日志（可接入 ELK、Loki 等日志系统）
        // 对于失败的请求，使用 warn 级别
        if (statusCode >= 400) {
          this.logger.warn(`[AUDIT-FAILED] ${JSON.stringify(auditLog)}`);
        } else {
          this.logger.log(`[AUDIT] ${JSON.stringify(auditLog)}`);
        }

        // 限制错误信息长度（在 try 块外定义，以便在 catch 块中使用）
        const errorText = finalErrorMessage 
          ? (finalErrorMessage.length > 5000 
              ? finalErrorMessage.substring(0, 5000) + '... [TRUNCATED]' 
              : finalErrorMessage)
          : undefined;

        // 保存到数据库（包括所有失败的请求，特别是 400 错误）
        try {
          const sanitizedBody = this.sanitizeBody(body);
          // 限制 body 字段大小（数据库字段是 Text 类型，但为了性能限制大小）
          const bodyText = sanitizedBody.length > 5000 
            ? sanitizedBody.substring(0, 5000) + '... [TRUNCATED]' 
            : sanitizedBody;

          await this.prisma.operationLog.create({
            data: {
              ip,
              userAgent: userAgent.substring(0, 500),
              userId: finalUserId || undefined,
              method,
              path: originalUrl.length > 1000 
                ? originalUrl.substring(0, 1000) + '... [TRUNCATED]' 
                : originalUrl,
              query: Object.keys(query).length > 0 
                ? JSON.stringify(query).substring(0, 2000) 
                : undefined,
              params: Object.keys(params).length > 0 
                ? JSON.stringify(params).substring(0, 2000) 
                : undefined,
              body: bodyText || undefined,
              statusCode,
              duration,
              requestTime,
              errorMessage: errorText,
            },
          });
        } catch (dbError: any) {
          // 数据库保存失败时，记录详细的错误信息到控制台
          // 这是关键：即使数据库操作失败，也要记录这个失败的操作
          const fallbackLog = {
            requestId,
            timestamp: new Date().toISOString(),
            type: 'DATABASE_LOG_SAVE_FAILED',
            originalRequest: {
              method,
              path: originalUrl,
              statusCode,
              duration,
              ip,
              userId: finalUserId,
            },
            databaseError: {
              message: dbError?.message || 'Unknown database error',
              code: dbError?.code || 'UNKNOWN',
              stack: dbError?.stack?.split('\n').slice(0, 10).join('\n'),
            },
            originalError: errorInfo ? {
              message: errorInfo.message,
              code: errorInfo.code,
            } : undefined,
          };

          // 使用 error 级别记录，确保这个失败的操作被记录
          this.logger.error(
            `[CRITICAL] Failed to save operation log to database - This operation log itself failed: ${method} ${originalUrl} - ${statusCode}`,
            JSON.stringify(fallbackLog, null, 2),
          );

          // 尝试使用备用机制：如果可能，记录到文件系统
          // 这里我们至少确保错误信息被详细记录到控制台
          this.logger.error(
            `[FALLBACK LOG] Operation that failed to save: ${JSON.stringify({
              method,
              path: originalUrl,
              statusCode,
              errorMessage: errorText,
              timestamp: requestTime.toISOString(),
            })}`,
          );
        }
      }
    });

    next();
  }

  /**
   * 生成请求 ID
   */
  private generateRequestId(): string {
    return `REQ-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  }

  /**
   * 获取客户端真实 IP
   */
  private getClientIP(req: Request): string {
    // 支持常见代理头
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string') {
      return forwarded.split(',')[0].trim();
    }

    const realIP = req.headers['x-real-ip'];
    if (typeof realIP === 'string') {
      return realIP;
    }

    // 支持 Cloudflare
    const cfConnectingIP = req.headers['cf-connecting-ip'];
    if (typeof cfConnectingIP === 'string') {
      return cfConnectingIP;
    }

    return req.ip || req.socket?.remoteAddress || 'Unknown';
  }

  /**
   * 判断是否需要记录到数据库
   * 记录所有 API 请求（包括 web 前端和 admin 管理系统）
   */
  private shouldLogToDatabase(method: string, path: string): boolean {
    // 排除健康检查、文档、静态资源等不需要记录的路径
    const excludePaths = [
      '/api/docs',
      '/api/health',
      '/favicon.ico',
      '/api/swagger',
      '/api/swagger-ui',
      '/api/openapi.json',
      '/api/openapi.yaml',
    ];
    if (excludePaths.some((p) => path.startsWith(p))) {
      return false;
    }

    // 排除静态资源文件
    const staticExtensions = ['.js', '.css', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.woff', '.woff2', '.ttf', '.eot'];
    if (staticExtensions.some((ext) => path.toLowerCase().endsWith(ext))) {
      return false;
    }

    // 记录所有 /api 开头的请求（包括 web 前端和 admin 管理系统）
    if (path.startsWith('/api')) {
      return true;
    }

    return false;
  }

  /**
   * 清理错误信息，移除敏感数据并限制长度
   */
  private sanitizeErrorMessage(message?: string, stack?: string, code?: string): string | undefined {
    if (!message && !code) {
      return undefined;
    }

    let errorMsg = '';
    
    if (code) {
      errorMsg += `[${code}] `;
    }
    
    if (message) {
      // 移除可能包含敏感信息的路径
      let sanitized = message.replace(/\/[^\s]+/g, '[PATH]');
      // 限制长度
      if (sanitized.length > 2000) {
        sanitized = sanitized.substring(0, 2000) + '... [TRUNCATED]';
      }
      errorMsg += sanitized;
    }

    // 如果有堆栈信息且错误信息较短，可以添加部分堆栈
    if (stack && errorMsg.length < 1500) {
      const stackLines = stack.split('\n').slice(0, 3).join(' | ');
      if (stackLines.length + errorMsg.length < 2000) {
        errorMsg += ` | Stack: ${stackLines}`;
      }
    }

    return errorMsg || undefined;
  }

  /**
   * 获取 HTTP 状态码对应的文本描述
   */
  private getStatusText(statusCode: number): string {
    const statusTexts: Record<number, string> = {
      400: 'Bad Request',
      401: 'Unauthorized',
      403: 'Forbidden',
      404: 'Not Found',
      409: 'Conflict',
      422: 'Unprocessable Entity',
      429: 'Too Many Requests',
      500: 'Internal Server Error',
      502: 'Bad Gateway',
      503: 'Service Unavailable',
    };
    return statusTexts[statusCode] || 'Error';
  }

  /**
   * 清理敏感数据（如密码）
   */
  private sanitizeBody(body: any): string {
    if (!body) {
      return '';
    }

    // 如果是字符串，直接返回（但限制长度）
    if (typeof body === 'string') {
      return body.length > 5000 ? body.substring(0, 5000) + '... [TRUNCATED]' : body;
    }

    // 如果是对象，进行敏感字段处理
    if (typeof body === 'object') {
      try {
    const sanitized = { ...body };
    const sensitiveFields = [
      'password',
      'oldPassword',
      'newPassword',
      'confirmPassword',
      'token',
      'secret',
          'accessToken',
          'refreshToken',
          'apiKey',
    ];

    for (const field of sensitiveFields) {
      if (sanitized[field]) {
        sanitized[field] = '[REDACTED]';
      }
    }

    const jsonStr = JSON.stringify(sanitized);
        return jsonStr.length > 5000 
          ? jsonStr.substring(0, 5000) + '... [TRUNCATED]' 
          : jsonStr;
      } catch (error) {
        // JSON 序列化失败时返回简化信息
        return '[Body serialization failed]';
      }
    }

    // 其他类型转换为字符串
    try {
      const str = String(body);
      return str.length > 5000 ? str.substring(0, 5000) + '... [TRUNCATED]' : str;
    } catch (error) {
      return '[Body conversion failed]';
    }
  }
}
