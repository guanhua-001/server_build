import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateMessageDto {
  @ApiProperty({ description: '接收者ID' })
  @IsString()
  receiverId: string;

  @ApiProperty({ description: '消息内容' })
  @IsString()
  @MinLength(1, { message: '消息内容不能为空' })
  content: string;
}
