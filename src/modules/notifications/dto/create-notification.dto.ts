import { IsString, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum NotificationType {
  SYSTEM = 'SYSTEM',
  COMMENT = 'COMMENT',
  LIKE = 'LIKE',
  FOLLOW = 'FOLLOW',
  ANSWER = 'ANSWER',
  MENTION = 'MENTION',
}

export class CreateNotificationDto {
  @ApiProperty({ description: '用户ID' })
  @IsString()
  userId: string;

  @ApiProperty({ description: '通知类型', enum: NotificationType })
  @IsEnum(NotificationType)
  type: NotificationType;

  @ApiProperty({ description: '通知标题', required: false })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ description: '通知内容' })
  @IsString()
  content: string;

  @ApiProperty({ description: '跳转链接', required: false })
  @IsOptional()
  @IsString()
  link?: string;
}
