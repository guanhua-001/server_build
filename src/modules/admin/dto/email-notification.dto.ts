import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsNotEmpty } from 'class-validator';

/**
 * 配置认领通知邮件模板 DTO
 */
export class UpdateClaimNotificationTemplateDto {
  @ApiProperty({ description: '邮件主题模板', example: '项目认领通知：{{projectTitle}}' })
  @IsString()
  @IsNotEmpty()
  subject: string;

  @ApiProperty({ description: '邮件内容模板（HTML格式）' })
  @IsString()
  @IsNotEmpty()
  content: string;
}

/**
 * 重发失败邮件 DTO
 */
export class ResendFailedEmailDto {
  @ApiPropertyOptional({ description: '是否修改邮件内容' })
  @IsOptional()
  modifyContent?: boolean;

  @ApiPropertyOptional({ description: '新的邮件主题（如果修改）' })
  @IsOptional()
  @IsString()
  subject?: string;

  @ApiPropertyOptional({ description: '新的邮件内容（如果修改）' })
  @IsOptional()
  @IsString()
  content?: string;
}

