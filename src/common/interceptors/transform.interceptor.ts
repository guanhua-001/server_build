import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/**
 * 分页元数据接口
 */
export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * 分页响应数据接口
 */
export interface PaginatedData<T> {
  data: T[];
  meta: PaginationMeta;
}

/**
 * 统一响应格式接口
 * 格式: { data: {}, meta: {}, code: number, msg: string }
 */
export interface ApiResponse<T = any> {
  data: T;
  meta?: PaginationMeta | Record<string, any>;
  code: number;
  msg: string;
}

/**
 * 响应转换拦截器
 * 统一 API 响应格式为: { data: {}, meta: {}, code: number, msg: string }
 */
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<
  T,
  ApiResponse<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    const ctx = context.switchToHttp();
    const response = ctx.getResponse();
    const statusCode = response.statusCode;

    return next.handle().pipe(
      map((data) => {
        // 如果返回的数据已经是分页格式 { data: [], meta: {} }
        if (data && typeof data === 'object' && 'data' in data && 'meta' in data) {
          const paginatedData = data as PaginatedData<any>;
          return {
            data: paginatedData.data,
            meta: paginatedData.meta,
            code: statusCode,
            msg: 'Success',
          } as ApiResponse<T>;
        }

        // 普通数据格式，返回空 meta 对象
        return {
          data: data as T,
          meta: {},
          code: statusCode,
          msg: 'Success',
        } as ApiResponse<T>;
      }),
    );
  }
}
