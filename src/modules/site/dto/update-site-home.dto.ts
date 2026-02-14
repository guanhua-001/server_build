import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
  IsInt,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

class SiteHomeStatDto {
  @ApiPropertyOptional({ description: '图标（Material Icon 名称）' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string;

  @ApiProperty({ description: '数值（如 500+）' })
  @IsString()
  @MaxLength(50)
  value: string;

  @ApiProperty({ description: '标签（如 合作机构）' })
  @IsString()
  @MaxLength(50)
  label: string;

  @ApiPropertyOptional({ description: '排序' })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

class SiteHomeHotSearchDto {
  @ApiProperty({ description: '显示文本' })
  @IsString()
  @MaxLength(50)
  label: string;

  @ApiPropertyOptional({ description: '链接地址' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  url?: string;

  @ApiPropertyOptional({ description: '排序' })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateSiteHomeDto {
  @ApiPropertyOptional({ description: '网站名称（导航/品牌展示）' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  siteName?: string;

  @ApiPropertyOptional({ description: '网站Logo（图片URL/Key）' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  logoUrl?: string;

  @ApiPropertyOptional({ description: '徽章文字' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  badge?: string;

  @ApiProperty({ description: '标题第一行' })
  @IsString()
  @MaxLength(50)
  titleLine1: string;

  @ApiProperty({ description: '标题第二行' })
  @IsString()
  @MaxLength(50)
  titleLine2: string;

  @ApiPropertyOptional({ description: '描述文字' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ description: '背景图片URL' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  backgroundImage?: string;

  @ApiPropertyOptional({ description: '热门搜索标题' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  hotSearchTitle?: string;

  @ApiProperty({ description: '统计卡片数据', type: [SiteHomeStatDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SiteHomeStatDto)
  stats: SiteHomeStatDto[];

  @ApiProperty({ description: '热门搜索', type: [SiteHomeHotSearchDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SiteHomeHotSearchDto)
  hotSearch: SiteHomeHotSearchDto[];
}
