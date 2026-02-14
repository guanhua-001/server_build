import { ArgumentsHost, Catch, ExceptionFilter, PayloadTooLargeException } from '@nestjs/common';
import { Response } from 'express';

/**
 * 文件大小超限异常过滤器
 */
@Catch(PayloadTooLargeException)
export class FileSizeExceptionFilter implements ExceptionFilter {
  catch(exception: PayloadTooLargeException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    response.status(413).json({
      statusCode: 413,
      message: '文件大小超过限制，单个文件最大支持 10MB',
      error: 'Payload Too Large',
    });
  }
}

