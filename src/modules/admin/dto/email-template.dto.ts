import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsNotEmpty, IsEnum, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

export enum EmailTemplateType {
  SINGLE_CLAIM = 'SINGLE_CLAIM', // 个人认领
  INSTITUTION_CLAIM = 'INSTITUTION_CLAIM', // 机构认领
  CRO_CLAIM = 'CRO_CLAIM', // CRO认领
  SMO_CLAIM = 'SMO_CLAIM', // SMO认领
  SPONSOR_CLAIM = 'SPONSOR_CLAIM', // 申办方认领
}

export class QueryEmailTemplateDto {
  @ApiPropertyOptional({ description: '页码', default: 1 })
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({ description: '每页数量', default: 10 })
  @IsOptional()
  @Type(() => Number)
  limit?: number = 10;

  @ApiPropertyOptional({ description: '模板类型', enum: EmailTemplateType })
  @IsOptional()
  @IsEnum(EmailTemplateType)
  type?: EmailTemplateType;

  @ApiPropertyOptional({ description: '搜索关键词（模板名称）' })
  @IsOptional()
  @IsString()
  keyword?: string;
}

export class CreateEmailTemplateDto {
  @ApiProperty({ description: '模板名称' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: '模板类型', enum: EmailTemplateType })
  @IsEnum(EmailTemplateType)
  type: EmailTemplateType;

  @ApiProperty({ description: '邮件主题模板' })
  @IsString()
  @IsNotEmpty()
  subject: string;

  @ApiProperty({ description: '邮件内容模板（HTML格式）' })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiPropertyOptional({ description: '邮件模板JSON数据（用于编辑）' })
  @IsOptional()
  @IsString()
  jsonContent?: string;

  @ApiPropertyOptional({ description: '模板描述' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: '可用变量说明（JSON格式）' })
  @IsOptional()
  @IsString()
  variables?: string;

  @ApiPropertyOptional({ description: '是否设为默认模板' })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class UpdateEmailTemplateDto {
  @ApiPropertyOptional({ description: '模板名称' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: '模板类型', enum: EmailTemplateType })
  @IsOptional()
  @IsEnum(EmailTemplateType)
  type?: EmailTemplateType;

  @ApiPropertyOptional({ description: '邮件主题模板' })
  @IsOptional()
  @IsString()
  subject?: string;

  @ApiPropertyOptional({ description: '邮件内容模板（HTML格式）' })
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ description: '邮件模板JSON数据（用于编辑）' })
  @IsOptional()
  @IsString()
  jsonContent?: string;

  @ApiPropertyOptional({ description: '模板描述' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: '可用变量说明（JSON格式）' })
  @IsOptional()
  @IsString()
  variables?: string;

  @ApiPropertyOptional({ description: '是否设为默认模板' })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

