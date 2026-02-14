import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdateSitePrivacyDto {
  @ApiProperty({
    description: '隐私政策内容（富文本HTML）',
    required: false,
  })
  @IsOptional()
  @IsString()
  content?: string;
}
