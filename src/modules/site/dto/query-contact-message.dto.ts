import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class QueryContactMessageDto {
  @ApiPropertyOptional({ description: '页码', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: '每页数量', default: 10, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    description: '状态',
    enum: ['NEW', 'PROCESSING', 'DONE', 'SPAM'],
  })
  @IsOptional()
  @IsIn(['NEW', 'PROCESSING', 'DONE', 'SPAM'])
  status?: 'NEW' | 'PROCESSING' | 'DONE' | 'SPAM';

  @ApiPropertyOptional({ description: '关键词（姓名/邮箱/公司/内容）' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  keyword?: string;
}
