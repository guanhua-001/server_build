import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export enum PostCategory {
  TECH_DISCUSSION = 'TECH_DISCUSSION',
  EXPERIENCE = 'EXPERIENCE',
  RESOURCE = 'RESOURCE',
  QA = 'QA',
  INDUSTRY = 'INDUSTRY',
}

export class CreatePostDto {
  @ApiProperty({ description: '帖子标题' })
  @IsString()
  @IsNotEmpty({ message: '标题不能为空' })
  title: string;

  @ApiProperty({ description: '帖子内容' })
  @IsString()
  @IsNotEmpty({ message: '内容不能为空' })
  content: string;

  @ApiProperty({ description: '帖子分类', enum: PostCategory })
  @IsEnum(PostCategory)
  category: PostCategory;

  @ApiPropertyOptional({
    description: '话题标签（可以是数组或逗号分隔的字符串）',
    example: ['临床试验', '新药研发'],
  })
  @IsOptional()
  tags?: string[] | string;

  @ApiProperty({ description: '作者ID' })
  @IsString()
  @IsNotEmpty({ message: '作者ID不能为空' })
  authorId: string;
}

export class CreateCommentDto {
  @ApiProperty({ description: '评论内容' })
  @IsString()
  @IsNotEmpty({ message: '评论内容不能为空' })
  content: string;

  @ApiPropertyOptional({ description: '父评论ID（用于回复）' })
  @IsOptional()
  @IsString()
  parentId?: string;

  @ApiProperty({ description: '作者ID' })
  @IsString()
  @IsNotEmpty({ message: '作者ID不能为空' })
  authorId: string;
}
