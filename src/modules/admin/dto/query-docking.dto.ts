import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsEnum,
  IsInt,
  Min,
  IsArray,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum DockingStatusEnum {
  PENDING = 'PENDING',
  CONTACTING = 'CONTACTING',
  NEGOTIATING = 'NEGOTIATING',
  CONTRACTED = 'CONTRACTED',
  CANCELLED = 'CANCELLED',
  FAILED = 'FAILED',
}

export enum EmailStatusEnum {
  PENDING = 'PENDING',
  SENT = 'SENT',
  FAILED = 'FAILED',
}

export class QueryDockingRecordDto {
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

  @ApiPropertyOptional({ description: '对接状态', enum: DockingStatusEnum })
  @IsOptional()
  @IsEnum(DockingStatusEnum)
  status?: DockingStatusEnum;

  @ApiPropertyOptional({ description: '搜索关键词' })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({ description: '项目ID' })
  @IsOptional()
  @IsString()
  projectId?: string;
}

export class QueryDockingEmailDto {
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

  @ApiPropertyOptional({ description: '邮件状态', enum: EmailStatusEnum })
  @IsOptional()
  @IsEnum(EmailStatusEnum)
  status?: EmailStatusEnum;

  @ApiPropertyOptional({ description: '对接记录ID' })
  @IsOptional()
  @IsString()
  dockingRecordId?: string;
}

export class UpdateDockingStatusDto {
  @ApiProperty({ description: '对接状态', enum: DockingStatusEnum })
  @IsEnum(DockingStatusEnum)
  status: DockingStatusEnum;

  @ApiPropertyOptional({ description: '备注' })
  @IsOptional()
  @IsString()
  remark?: string;

  @ApiPropertyOptional({ description: '是否向医疗机构发送邮件推送企业需求', default: false })
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  sendEmailToInstitution?: boolean;
}

export class SendEmailDto {
  @ApiProperty({ description: '邮件主题' })
  @IsString()
  subject: string;

  @ApiProperty({ description: '邮件内容' })
  @IsString()
  content: string;

  @ApiProperty({ description: '收件人列表' })
  @IsArray()
  @IsString({ each: true })
  recipients: string[];

  @ApiPropertyOptional({ description: '抄送列表' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  cc?: string[];

  @ApiPropertyOptional({ description: '关联对接记录ID' })
  @IsOptional()
  @IsString()
  dockingRecordId?: string;
}
