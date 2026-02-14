import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

class SiteFooterColumnItemDto {
  @ApiProperty({ description: '标签' })
  @IsString()
  @MaxLength(50)
  label: string;

  @ApiProperty({ description: '链接 URL' })
  @IsString()
  @MaxLength(500)
  url: string;

  @ApiPropertyOptional({ description: '排序' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

class SiteFooterColumnDto {
  @ApiProperty({ description: '列标题' })
  @IsString()
  @MaxLength(50)
  title: string;

  @ApiPropertyOptional({ description: '排序' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiProperty({ description: '链接项列表' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SiteFooterColumnItemDto)
  items: SiteFooterColumnItemDto[];
}

class SiteFooterLinkDto {
  @ApiProperty({ description: '标签' })
  @IsString()
  @MaxLength(50)
  label: string;

  @ApiProperty({ description: '链接 URL' })
  @IsString()
  @MaxLength(500)
  url: string;

  @ApiPropertyOptional({ description: '排序' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateSiteFooterDto {
  @ApiPropertyOptional({ description: 'Logo 图标' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  logoIcon?: string;

  @ApiProperty({ description: 'Logo 文字' })
  @IsString()
  @MaxLength(50)
  logoText: string;

  @ApiPropertyOptional({ description: '服务范围' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ description: '电话' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  phone?: string;

  @ApiPropertyOptional({ description: '地址' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  address?: string;

  @ApiPropertyOptional({ description: '邮箱' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  email?: string;

  @ApiPropertyOptional({ description: '版权信息' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  copyright?: string;

  @ApiPropertyOptional({ description: '备案号' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  icpNumber?: string;

  @ApiPropertyOptional({ description: '备案链接' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  icpUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SiteFooterColumnDto)
  columns?: SiteFooterColumnDto[];

  @ApiProperty({ description: '底部链接列表' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SiteFooterLinkDto)
  links: SiteFooterLinkDto[];
}
