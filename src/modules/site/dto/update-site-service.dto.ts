import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdateSiteServiceDto {
  @ApiProperty({
    description: '服务内容（富文本HTML）',
    required: false,
  })
  @IsOptional()
  @IsString()
  content?: string;
}

