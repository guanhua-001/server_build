import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

/**
 * 客户端信息接口
 */
export interface ClientInfo {
  ip: string;
  userAgent: string;
  referer?: string;
  origin?: string;
}

/**
 * 获取客户端信息装饰器
 * 用于在控制器中获取请求的客户端信息
 *
 * @example
 * @Get()
 * async getUser(@GetClientInfo() clientInfo: ClientInfo) {
 *   console.log(clientInfo.ip);
 * }
 */
export const GetClientInfo = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): ClientInfo => {
    const request = ctx.switchToHttp().getRequest<Request>();

    return {
      ip: getClientIP(request),
      userAgent: request.headers['user-agent'] || 'Unknown',
      referer: request.headers['referer'],
      origin: request.headers['origin'],
    };
  },
);

/**
 * 获取客户端真实 IP
 * 支持从代理头中获取真实IP（X-Forwarded-For, X-Real-IP, CF-Connecting-IP等）
 */
export function getClientIP(request: Request): string {
  // 1. 优先从 X-Forwarded-For 获取（可能包含多个IP，取第一个）
  const forwarded = request.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    const ips = forwarded.split(',').map(ip => ip.trim()).filter(ip => ip);
    // 过滤掉本地回环地址
    const realIps = ips.filter(ip => 
      ip !== '127.0.0.1' && 
      ip !== '::1' && 
      ip !== '::ffff:127.0.0.1' &&
      !ip.startsWith('::ffff:127.0.0.1')
    );
    if (realIps.length > 0) {
      return realIps[0];
    }
    if (ips.length > 0) {
      return ips[0];
    }
  }

  // 2. 从 X-Real-IP 获取
  const realIP = request.headers['x-real-ip'];
  if (typeof realIP === 'string') {
    const ip = realIP.trim();
    if (ip && ip !== '127.0.0.1' && ip !== '::1' && ip !== '::ffff:127.0.0.1') {
      return ip;
    }
  }

  // 3. 支持 Cloudflare
  const cfConnectingIP = request.headers['cf-connecting-ip'];
  if (typeof cfConnectingIP === 'string') {
    const ip = cfConnectingIP.trim();
    if (ip && ip !== '127.0.0.1' && ip !== '::1' && ip !== '::ffff:127.0.0.1') {
      return ip;
    }
  }

  const trueClientIP = request.headers['true-client-ip'];
  if (typeof trueClientIP === 'string') {
    const ip = trueClientIP.trim();
    if (ip && ip !== '127.0.0.1' && ip !== '::1' && ip !== '::ffff:127.0.0.1') {
      return ip;
    }
  }

  const ip = request.ip || request.socket?.remoteAddress;
  if (ip && ip !== '127.0.0.1' && ip !== '::1' && ip !== '::ffff:127.0.0.1') {
    return ip;
  }

  if (ip) {
    return ip;
  }

  return 'Unknown';
}
