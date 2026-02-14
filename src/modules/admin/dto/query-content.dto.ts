import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export enum ContentType {
  POST = 'POST',
  QUESTION = 'QUESTION',
  ANSWER = 'ANSWER',
  COMMENT = 'COMMENT',
  NEWS = 'NEWS',
}

export enum ContentAuditStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export class QueryContentAuditDto {
  @ApiPropertyOptional({ description: '页码', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: '每页数量', default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;

  @ApiPropertyOptional({ description: '内容类型', enum: ContentType })
  @IsOptional()
  @IsEnum(ContentType)
  contentType?: ContentType;

  @ApiPropertyOptional({ description: '审核状态', enum: ContentAuditStatus })
  @IsOptional()
  @IsEnum(ContentAuditStatus)
  status?: ContentAuditStatus;

  @ApiPropertyOptional({ description: '搜索关键词' })
  @IsOptional()
  @IsString()
  keyword?: string;
}

export class AuditContentDto {
  @ApiPropertyOptional({
    description: '审核状态',
    enum: ['APPROVED', 'REJECTED', 'PENDING'],
  })
  @IsString()
  status: 'APPROVED' | 'REJECTED' | 'PENDING';

  @ApiPropertyOptional({ description: '拒绝/下架原因' })
  @IsOptional()
  @IsString()
  reason?: string;
}
