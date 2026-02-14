import { SetMetadata } from '@nestjs/common';

/**
 * 公开接口标记
 * 使用此装饰器标记的接口不需要认证
 */
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
