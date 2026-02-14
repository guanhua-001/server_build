import { SetMetadata } from '@nestjs/common';

/**
 * 跳过内容清洗标记
 * 使用此装饰器标记的接口参数不会进行 SQL 注入检测
 */
export const SKIP_SANITIZE_KEY = 'skipSanitize';
export const SkipSanitize = () => SetMetadata(SKIP_SANITIZE_KEY, true);
