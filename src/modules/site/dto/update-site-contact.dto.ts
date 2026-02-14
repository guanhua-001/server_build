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

class SiteContactInfoItemDto {
  @ApiPropertyOptional({ description: '图标（material-symbols 名称）' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string;

  @ApiProperty({ description: '标题' })
  @IsString()
  @MaxLength(50)
  title: string;

  @ApiProperty({ description: '内容' })
  @IsString()
  @MaxLength(500)
  content: string;

  @ApiPropertyOptional({ description: '排序' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

class SiteOfficeItemDto {
  @ApiProperty({ description: '城市' })
  @IsString()
  @MaxLength(50)
  city: string;

  @ApiProperty({ description: '地址' })
  @IsString()
  @MaxLength(200)
  address: string;

  @ApiPropertyOptional({ description: '类型（总部/分公司/办事处）' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  type?: string;

  @ApiPropertyOptional({ description: '排序' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

class SiteSocialLinkItemDto {
  @ApiProperty({ description: '平台标识（如 wechat / video / website）' })
  @IsString()
  @MaxLength(50)
  platform: string;

  @ApiPropertyOptional({ description: '图标（material-symbols 名称）' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string;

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

class SiteInquiryTypeItemDto {
  @ApiProperty({ description: '咨询类型名称' })
  @IsString()
  @MaxLength(50)
  name: string;

  @ApiPropertyOptional({ description: '排序' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateSiteContactDto {
  @ApiProperty({ description: '头图区标题' })
  @IsString()
  @MaxLength(50)
  heroTitle: string;

  @ApiPropertyOptional({ description: '头图区描述' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  heroDescription?: string;

  @ApiProperty({ description: '表单标题' })
  @IsString()
  @MaxLength(50)
  formTitle: string;

  @ApiProperty({ description: '信息栏标题' })
  @IsString()
  @MaxLength(50)
  infoTitle: string;

  @ApiProperty({ description: '社交栏标题' })
  @IsString()
  @MaxLength(50)
  socialTitle: string;

  @ApiProperty({ description: '办公地点标题' })
  @IsString()
  @MaxLength(50)
  officeTitle: string;

  @ApiPropertyOptional({ description: '地图区标题/文案（可选）' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  mapTitle?: string;

  @ApiProperty({ description: '联系信息卡片列表' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SiteContactInfoItemDto)
  contactInfo: SiteContactInfoItemDto[];

  @ApiProperty({ description: '办公地点列表' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SiteOfficeItemDto)
  offices: SiteOfficeItemDto[];

  @ApiProperty({ description: '社交媒体链接列表' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SiteSocialLinkItemDto)
  socialLinks: SiteSocialLinkItemDto[];

  @ApiProperty({ description: '咨询类型下拉选项列表' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SiteInquiryTypeItemDto)
  inquiryTypes: SiteInquiryTypeItemDto[];
}
