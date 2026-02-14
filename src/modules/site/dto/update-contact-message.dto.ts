import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateContactMessageDto {
  @ApiPropertyOptional({
    description: '状态',
    enum: ['NEW', 'PROCESSING', 'DONE', 'SPAM'],
  })
  @IsOptional()
  @IsIn(['NEW', 'PROCESSING', 'DONE', 'SPAM'])
  status?: 'NEW' | 'PROCESSING' | 'DONE' | 'SPAM';

  @ApiPropertyOptional({ description: '备注（后台跟进记录）' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  remark?: string;
}
