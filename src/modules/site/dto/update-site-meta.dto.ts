import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateSiteMetaDto {
  @ApiPropertyOptional({ description: '网站标题' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ description: '网站描述' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ description: '关键词（逗号分隔）' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  keywords?: string;

  @ApiPropertyOptional({ description: '作者' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  author?: string;

  @ApiPropertyOptional({ description: '网站图标URL (Favicon)' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  faviconUrl?: string;

  @ApiPropertyOptional({ description: 'Open Graph 标题' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  ogTitle?: string;

  @ApiPropertyOptional({ description: 'Open Graph 描述' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  ogDescription?: string;

  @ApiPropertyOptional({ description: 'Open Graph 图片URL' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  ogImage?: string;

  @ApiPropertyOptional({ description: 'Open Graph 类型' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  ogType?: string;

  @ApiPropertyOptional({ description: 'Open Graph 网站名称' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  ogSiteName?: string;

  @ApiPropertyOptional({ description: 'Twitter Card 类型' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  twitterCard?: string;

  @ApiPropertyOptional({ description: 'Twitter 标题' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  twitterTitle?: string;

  @ApiPropertyOptional({ description: 'Twitter 描述' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  twitterDescription?: string;

  @ApiPropertyOptional({ description: 'Twitter 图片URL' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  twitterImage?: string;

  @ApiPropertyOptional({ description: '规范URL' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  canonicalUrl?: string;

  @ApiPropertyOptional({ description: 'Robots指令' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  robots?: string;

  @ApiPropertyOptional({ description: 'Viewport设置' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  viewport?: string;
}
