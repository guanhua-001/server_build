import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../modules/prisma/prisma.service';

/**
 * 安全事件类型
 */
export enum SecurityEventType {
  SQL_INJECTION = 'SQL_INJECTION',
  XSS_ATTEMPT = 'XSS_ATTEMPT',
  RATE_LIMIT = 'RATE_LIMIT',
  AUTH_FAILURE = 'AUTH_FAILURE',
  BRUTE_FORCE = 'BRUTE_FORCE',
  UNAUTHORIZED_ACCESS = 'UNAUTHORIZED_ACCESS',
  SUSPICIOUS_ACTIVITY = 'SUSPICIOUS_ACTIVITY',
}

/**
 * 安全事件严重程度
 */
export enum SecuritySeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

/**
 * 安全事件数据
 */
export interface SecurityEvent {
  eventType: SecurityEventType;
  severity: SecuritySeverity;
  ip: string;
  userAgent?: string;
  userId?: string;
  path?: string;
  payload?: string;
  description: string;
}

/**
 * 安全服务
 * 处理安全相关的日志记录和事件处理
 */
@Injectable()
export class SecurityService {
  private readonly logger = new Logger('Security');

  constructor(private readonly prisma: PrismaService) {}

  /**
   * 记录安全事件
   */
  async logSecurityEvent(event: SecurityEvent): Promise<void> {
    // 输出到控制台
    const logLevel = this.getLogLevel(event.severity);
    const message = `[${event.eventType}] ${event.description} - IP: ${event.ip}`;

    switch (logLevel) {
      case 'error':
        this.logger.error(message, JSON.stringify(event));
        break;
      case 'warn':
        this.logger.warn(message, JSON.stringify(event));
        break;
      default:
        this.logger.log(message, JSON.stringify(event));
    }

    // 尝试保存到数据库
    try {
      await this.prisma.securityLog.create({
        data: {
          eventType: event.eventType,
          severity: event.severity,
          ip: event.ip,
          userAgent: event.userAgent,
          userId: event.userId,
          path: event.path,
          payload: event.payload?.substring(0, 2000), // 限制大小
          description: event.description,
        },
      });
    } catch (error) {
      // 数据库不可用时仅记录到日志
      this.logger.warn(
        `Failed to save security event to database: ${error.message}`,
      );
    }
  }

  /**
   * 检查 IP 是否被封禁
   */
  async isIPBlocked(ip: string): Promise<boolean> {
    try {
      // 检查最近1小时内该IP的高危事件数量
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

      const count = await this.prisma.securityLog.count({
        where: {
          ip,
          severity: { in: ['HIGH', 'CRITICAL'] },
          createdAt: { gte: oneHourAgo },
        },
      });

      // 如果高危事件超过10次，封禁该IP
      return count >= 10;
    } catch {
      return false;
    }
  }

  /**
   * 获取日志级别
   */
  private getLogLevel(severity: SecuritySeverity): 'log' | 'warn' | 'error' {
    switch (severity) {
      case SecuritySeverity.CRITICAL:
      case SecuritySeverity.HIGH:
        return 'error';
      case SecuritySeverity.MEDIUM:
        return 'warn';
      default:
        return 'log';
    }
  }

  /**
   * 记录 SQL 注入尝试
   */
  async logSQLInjectionAttempt(
    ip: string,
    path: string,
    payload: string,
    userAgent?: string,
    userId?: string,
  ): Promise<void> {
    await this.logSecurityEvent({
      eventType: SecurityEventType.SQL_INJECTION,
      severity: SecuritySeverity.HIGH,
      ip,
      userAgent,
      userId,
      path,
      payload,
      description: `SQL injection attempt detected from IP ${ip} on path ${path}`,
    });
  }

  /**
   * 记录 XSS 尝试
   */
  async logXSSAttempt(
    ip: string,
    path: string,
    payload: string,
    userAgent?: string,
    userId?: string,
  ): Promise<void> {
    await this.logSecurityEvent({
      eventType: SecurityEventType.XSS_ATTEMPT,
      severity: SecuritySeverity.MEDIUM,
      ip,
      userAgent,
      userId,
      path,
      payload,
      description: `XSS attempt detected from IP ${ip} on path ${path}`,
    });
  }

  /**
   * 记录速率限制触发
   */
  async logRateLimitExceeded(
    ip: string,
    path: string,
    userAgent?: string,
    userId?: string,
  ): Promise<void> {
    await this.logSecurityEvent({
      eventType: SecurityEventType.RATE_LIMIT,
      severity: SecuritySeverity.LOW,
      ip,
      userAgent,
      userId,
      path,
      description: `Rate limit exceeded from IP ${ip} on path ${path}`,
    });
  }

  /**
   * 记录认证失败
   */
  async logAuthFailure(
    ip: string,
    path: string,
    reason: string,
    userAgent?: string,
    userId?: string,
  ): Promise<void> {
    await this.logSecurityEvent({
      eventType: SecurityEventType.AUTH_FAILURE,
      severity: SecuritySeverity.MEDIUM,
      ip,
      userAgent,
      userId,
      path,
      description: `Authentication failure from IP ${ip}: ${reason}`,
    });
  }
}
