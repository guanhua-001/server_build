import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export enum NewsCategory {
  POLICY = 'POLICY',
  REPORT = 'REPORT',
  INNOVATION = 'INNOVATION',
  GUIDE = 'GUIDE',
  STATISTICS = 'STATISTICS',
  EXPERIENCE = 'EXPERIENCE',
}

export class CreateNewsDto {
  @ApiProperty({ description: '行业资讯标题' })
  @IsString()
  @IsNotEmpty({ message: '标题不能为空' })
  title: string;

  @ApiPropertyOptional({ description: '摘要' })
  @IsOptional()
  @IsString()
  summary?: string;

  @ApiPropertyOptional({ description: '内容' })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiProperty({ description: '行业资讯分类', enum: NewsCategory })
  @IsEnum(NewsCategory)
  category: NewsCategory;

  @ApiPropertyOptional({ description: '封面图片URL' })
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional({ description: '是否为焦点行业资讯', default: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;
}
