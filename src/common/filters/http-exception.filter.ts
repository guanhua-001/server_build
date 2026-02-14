import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

/**
 * 错误响应接口
 * 统一格式: { data: {}, meta: {}, code: number, msg: string }
 */
interface ErrorResponse {
  data: null;
  meta?: {
    path: string;
    timestamp: string;
    requestId?: string;
    error?: string;
  };
  code: number;
  msg: string;
}

/**
 * 全局 HTTP 异常过滤器
 * 统一处理所有 HTTP 异常，返回标准格式
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // 获取状态码
    const status = this.getStatus(exception);

    // 获取错误消息
    const message = this.getMessage(exception);

    // 获取错误名称
    const error = this.getErrorName(exception, status);

    // 生成请求 ID
    const requestId = this.generateRequestId();

    // 获取客户端 IP
    const ip = this.getClientIP(request);

    // 将错误信息存储到请求对象，供日志中间件使用
    // 这样中间件可以在 res.on('finish') 时获取错误信息并记录到数据库
    (request as any).errorInfo = {
      message: exception?.message || message,
      code: exception?.code || status.toString(),
      stack: exception?.stack,
      name: exception?.name || error,
    };

    // 构建错误响应（统一格式: { data: {}, meta: {}, code: number, msg: string }）
    const errorResponse: ErrorResponse = {
      data: null,
      meta: {
        path: request.url,
        timestamp: new Date().toISOString(),
        requestId,
        error,
      },
      code: status,
      msg: message,
    };

    // 记录错误日志
    this.logError(request, exception, status, ip, requestId);

    // 返回响应
    response.status(status).json(errorResponse);
  }

  /**
   * 获取 HTTP 状态码
   */
  private getStatus(exception: any): number {
    if (exception instanceof HttpException) {
      return exception.getStatus();
    }

    // Prisma 错误处理
    if (exception?.code) {
      switch (exception.code) {
        case 'P2002': // 唯一约束冲突
          return HttpStatus.CONFLICT;
        case 'P2025': // 记录未找到
          return HttpStatus.NOT_FOUND;
        case 'P2003': // 外键约束失败
          return HttpStatus.BAD_REQUEST;
        default:
          return HttpStatus.INTERNAL_SERVER_ERROR;
      }
    }

    return HttpStatus.INTERNAL_SERVER_ERROR;
  }

  /**
   * 获取错误消息
   */
  private getMessage(exception: any): string {
    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      if (typeof response === 'object' && response !== null) {
        const resp = response as any;
        // 处理 ValidationPipe 的错误格式
        if (Array.isArray(resp.message)) {
          return resp.message.join('; ');
        }
        return resp.message || exception.message;
      }
      return response;
    }

    // Prisma 错误处理
    if (exception?.code) {
      switch (exception.code) {
        // case 'P2002':
        //   return `数据已存在：${this.extractPrismaField(exception)}`;
        // case 'P2025':
        //   return '请求的数据不存在';
        // case 'P2003':
        //   return '关联数据不存在或无效';
        // case 'P2021':
        // case 'P2022':
        //   return '数据库结构未更新';
        default:
          return '操作失败，请稍后重试';
      }
    }

    // 避免暴露内部错误细节
    if (process.env.NODE_ENV === 'production') {
      return '服务器内部错误，请稍后重试';
    }

    return exception?.message || '未知错误';
  }

  /**
   * 提取 Prisma 错误字段
   */
  private extractPrismaField(exception: any): string {
    try {
      const meta = exception.meta;
      if (meta?.target) {
        return Array.isArray(meta.target)
          ? meta.target.join(', ')
          : meta.target;
      }
    } catch {
      // ignore
    }
    return '某字段';
  }

  /**
   * 获取错误名称
   */
  private getErrorName(exception: any, status: number): string {
    if (exception instanceof HttpException) {
      return exception.name;
    }

    // 根据状态码返回错误名称
    const statusNames: Record<number, string> = {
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

    return statusNames[status] || 'Error';
  }

  /**
   * 生成请求 ID
   */
  private generateRequestId(): string {
    return `ERR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  }

  /**
   * 获取客户端 IP
   */
  private getClientIP(request: Request): string {
    const forwarded = request.headers['x-forwarded-for'];
    if (typeof forwarded === 'string') {
      return forwarded.split(',')[0].trim();
    }
    return request.ip || request.socket?.remoteAddress || 'Unknown';
  }

  /**
   * 记录错误日志
   */
  private logError(
    request: Request,
    exception: any,
    status: number,
    ip: string,
    requestId: string,
  ) {
    const { method, url, body, headers } = request;
    const userAgent = headers['user-agent'] || 'Unknown';

    // 构建日志消息
    const logMessage = {
      requestId,
      method,
      url,
      status,
      ip,
      userAgent: userAgent.substring(0, 100),
      error: exception?.message || 'Unknown error',
      stack: exception?.stack?.split('\n').slice(0, 5).join('\n'),
    };

    // 根据状态码级别记录日志
    if (status >= 500) {
      this.logger.error(
        `[${requestId}] 服务器错误: ${method} ${url} - ${status}`,
        JSON.stringify(logMessage, null, 2),
      );
    } else if (status >= 400) {
      this.logger.warn(
        `[${requestId}] 客户端错误: ${method} ${url} - ${status}`,
        JSON.stringify(logMessage),
      );
    }
  }
}
