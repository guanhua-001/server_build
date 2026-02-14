import {
  IsString,
  IsArray,
  IsOptional,
  MinLength,
  MaxLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateQuestionDto {
  @ApiProperty({ description: '问题标题' })
  @IsString()
  @MinLength(5, { message: '标题至少5个字符' })
  @MaxLength(200, { message: '标题最多200个字符' })
  title: string;

  @ApiProperty({ description: '问题内容' })
  @IsString()
  @MinLength(10, { message: '内容至少10个字符' })
  content: string;

  @ApiProperty({ description: '标签', required: false })
  @IsOptional()
  @IsString()
  tags?: string;
}

export class CreateAnswerDto {
  @ApiProperty({ description: '回答内容' })
  @IsString()
  @MinLength(5, { message: '回答内容至少5个字符' })
  content: string;
}
