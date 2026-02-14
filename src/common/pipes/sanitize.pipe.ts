import {
  PipeTransform,
  Injectable,
  ArgumentMetadata,
  BadRequestException,
  Inject,
  Optional,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { Request } from 'express';
import { SecurityService, SecurityEventType, SecuritySeverity } from '../services/security.service';

/**
 * SQL 注入危险模式
 */
const SQL_INJECTION_PATTERNS = [
  // 基础 SQL 关键字
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|TRUNCATE|ALTER|CREATE|REPLACE)\b)/gi,
  // UNION 注入
  /(\bUNION\b\s*(ALL\s*)?\bSELECT\b)/gi,
  // 注释注入
  /(--|\/\*|\*\/|#)/g,
  // 分号分隔多语句
  /;\s*(SELECT|INSERT|UPDATE|DELETE|DROP|TRUNCATE)/gi,
  // 引号转义攻击
  /('|")\s*(OR|AND)\s*('|"|\d)/gi,
  // 等号攻击
  /'\s*(OR|AND)\s*\d+\s*=\s*\d+/gi,
  // 函数注入
  /(\b(EXEC|EXECUTE|XP_|SP_|0x)\b)/gi,
  // 延时注入
  /(\b(SLEEP|BENCHMARK|WAITFOR)\b)/gi,
  // 堆叠查询
  /;\s*--/g,
];

/**
 * XSS 危险模式
 */
const XSS_PATTERNS = [
  // Script 标签
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  // 事件处理器
  /\bon\w+\s*=/gi,
  // JavaScript 伪协议
  /javascript\s*:/gi,
  // Data URL with script
  /data\s*:\s*text\/html/gi,
  // 表达式
  /expression\s*\(/gi,
  // VBScript
  /vbscript\s*:/gi,
];

/**
 * 数据清洗管道
 * 防止 SQL 注入和 XSS 攻击
 */
@Injectable()
export class SanitizePipe implements PipeTransform {
  constructor(
    @Optional() @Inject(REQUEST) private readonly request?: Request,
    @Optional() private readonly securityService?: SecurityService,
  ) {}

  transform(value: any, metadata: ArgumentMetadata) {
    if (value === null || value === undefined) {
      return value;
    }

    // 处理不同类型的数据
    if (typeof value === 'string') {
      return this.sanitizeString(value, metadata);
    }

    if (Array.isArray(value)) {
      return value.map((item) => this.transform(item, metadata));
    }

    if (typeof value === 'object') {
      return this.sanitizeObject(value, metadata);
    }

    return value;
  }

  /**
   * 清洗字符串
   */
  private sanitizeString(value: string, metadata: ArgumentMetadata): string {
    const originalValue = value;
    const originalTrimmed = originalValue.trim();
    
    let cleaned = value;
    cleaned = this.sanitizeSQLContent(cleaned);
    cleaned = this.sanitizeXSSContent(cleaned);
    cleaned = this.cleanDangerousChars(cleaned);
    
    // 如果清洗后内容为空或只有空格，但原始内容不为空，说明检测到恶意内容
    const trimmedCleaned = cleaned.trim();
    if (!trimmedCleaned && originalTrimmed) {
      // 检查是否是内容字段（content, description, body 等）
      // metadata.data 在对象属性清洗时可能包含字段名
      const fieldName = metadata.data || '';
      const isContentField = typeof fieldName === 'string' && 
        ['content', 'description', 'body', 'text', 'message', 'comment', 'title'].some(
          name => fieldName.toLowerCase().includes(name)
        );
      
      // 如果无法确定字段名，或者确定是内容字段，都抛出错误
      // 这样可以避免用户提交恶意内容后看到"内容不能为空"的模糊提示
      if (!fieldName || isContentField) {
        throw new BadRequestException(
          '检测到恶意内容（XSS 或 SQL 注入），内容已被拒绝。请检查输入内容。'
        );
      }
    }
    
    return cleaned;
  }

  /**
   * 清洗对象
   */
  private sanitizeObject(
    obj: Record<string, any>,
    metadata: ArgumentMetadata,
  ): Record<string, any> {
    const sanitized: Record<string, any> = {};

    for (const [key, value] of Object.entries(obj)) {
      // 跳过文件对象
      if (value instanceof Buffer || value?.buffer instanceof ArrayBuffer) {
        sanitized[key] = value;
        continue;
      }

      sanitized[key] = this.transform(value, {
        ...metadata,
        data: key,
      });
    }

    return sanitized;
  }

  /**
   * 清理危险字符
   */
  private cleanDangerousChars(value: string): string {
    return (
      value
        // 移除 NULL 字节
        .replace(/\x00/g, '')
        // 规范化空格
        .replace(/\s+/g, ' ')
        .trim()
    );
  }

  private sanitizeSQLContent(value: string): string {
    if (value.length < 3) {
      return value;
    }
    let cleaned = value;
    let hasSQLInjection = false;
    
    // 先保护 HTML 颜色值中的 # 号，将其临时替换为占位符
    const colorPlaceholder = '__COLOR_HASH_PLACEHOLDER__';
    const colorPattern = /#[a-fA-F0-9]{3,6}/gi;
    const colorValues: string[] = [];
    let placeholderIndex = 0;
    
    // 保存所有颜色值并替换为占位符
    cleaned = cleaned.replace(colorPattern, (match) => {
      colorValues.push(match);
      return `${colorPlaceholder}${placeholderIndex++}`;
    });
    
    // 对占位符后的内容进行 SQL 注入检测
    for (const pattern of SQL_INJECTION_PATTERNS) {
      if (pattern.test(cleaned)) {
        hasSQLInjection = true;
        cleaned = cleaned.replace(pattern, ' ');
      }
    }
    
    // 恢复颜色值
    colorValues.forEach((color, index) => {
      cleaned = cleaned.replace(`${colorPlaceholder}${index}`, color);
    });

    // 记录 SQL 注入尝试
    if (hasSQLInjection && this.securityService && this.request) {
      const ip = this.getClientIP();
      const path = this.request.path || this.request.url;
      const userAgent = this.request.headers['user-agent'];
      const userId = (this.request as any).user?.id;
      
      this.securityService.logSQLInjectionAttempt(
        ip,
        path,
        value.substring(0, 500),
        userAgent,
        userId,
      ).catch(() => {
      });
    }

    return cleaned;
  }

  private sanitizeXSSContent(value: string): string {
    let cleaned = value;
    let hasXSS = false;
    
    for (const pattern of XSS_PATTERNS) {
      if (pattern.test(value)) {
        hasXSS = true;
        cleaned = cleaned.replace(pattern, ' ');
      }
    }

    // 记录 XSS 尝试
    if (hasXSS && this.securityService && this.request) {
      const ip = this.getClientIP();
      const path = this.request.path || this.request.url;
      const userAgent = this.request.headers['user-agent'];
      const userId = (this.request as any).user?.id;
      
      this.securityService.logXSSAttempt(
        ip,
        path,
        value.substring(0, 500),
        userAgent,
        userId,
      ).catch(() => {
      });
    }

    return cleaned;
  }

  /**
   * 获取客户端 IP
   */
  private getClientIP(): string {
    if (!this.request) {
      return 'Unknown';
    }

    const forwarded = this.request.headers['x-forwarded-for'];
    if (typeof forwarded === 'string') {
      return forwarded.split(',')[0].trim();
    }

    const realIP = this.request.headers['x-real-ip'];
    if (typeof realIP === 'string') {
      return realIP;
    }

    const cfConnectingIP = this.request.headers['cf-connecting-ip'];
    if (typeof cfConnectingIP === 'string') {
      return cfConnectingIP;
    }

    return this.request.ip || this.request.socket?.remoteAddress || 'Unknown';
  }
}

/**
 * 内容清洗管道（用于文章、帖子等富文本内容）
 * 允许部分 HTML，但过滤危险标签和属性
 */
@Injectable()
export class ContentSanitizePipe implements PipeTransform {
  // 允许的 HTML 标签
  private readonly allowedTags = [
    'p',
    'br',
    'strong',
    'em',
    'u',
    's',
    'blockquote',
    'code',
    'pre',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'ul',
    'ol',
    'li',
    'a',
    'img',
    'table',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
    'div',
    'span',
  ];

  // 允许的属性
  private readonly allowedAttributes: Record<string, string[]> = {
    a: ['href', 'title', 'target'],
    img: ['src', 'alt', 'width', 'height'],
    '*': ['class', 'id', 'style'],
  };

  // 危险属性
  private readonly dangerousAttributes = [
    'onclick',
    'onerror',
    'onload',
    'onmouseover',
    'onfocus',
    'onblur',
    'onkeydown',
    'onkeyup',
    'onkeypress',
    'onsubmit',
    'onchange',
  ];

  transform(value: any, metadata: ArgumentMetadata) {
    if (typeof value !== 'string') {
      return value;
    }

    return this.sanitizeHTML(value);
  }

  /**
   * 清洗 HTML 内容
   */
  private sanitizeHTML(html: string): string {
    // 移除所有危险事件处理器
    let cleaned = html;
    for (const attr of this.dangerousAttributes) {
      const regex = new RegExp(`\\s*${attr}\\s*=\\s*["'][^"']*["']`, 'gi');
      cleaned = cleaned.replace(regex, '');
    }

    // 移除 script 标签
    cleaned = cleaned.replace(
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      '',
    );

    // 移除 style 标签中的危险内容
    cleaned = cleaned.replace(/expression\s*\([^)]*\)/gi, '');
    cleaned = cleaned.replace(/javascript\s*:/gi, '');
    cleaned = cleaned.replace(/vbscript\s*:/gi, '');

    // 移除 iframe 标签
    cleaned = cleaned.replace(
      /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
      '',
    );

    // 移除 object 和 embed 标签
    cleaned = cleaned.replace(
      /<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi,
      '',
    );
    cleaned = cleaned.replace(/<embed\b[^>]*\/?>/gi, '');

    // 清理链接中的 javascript
    cleaned = cleaned.replace(
      /href\s*=\s*["']javascript:[^"']*["']/gi,
      'href="#"',
    );

    return cleaned;
  }
}
