import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateContactMessageDto {
  @ApiProperty({ description: '姓名' })
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  name: string;

  @ApiPropertyOptional({ description: '公司名称' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  company?: string;

  @ApiProperty({ description: '电子邮箱' })
  @IsEmail()
  @MaxLength(200)
  email: string;

  @ApiPropertyOptional({ description: '联系电话' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  phone?: string;

  @ApiPropertyOptional({ description: '咨询类型' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  inquiryType?: string;

  @ApiProperty({ description: '留言内容' })
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  message: string;
}
