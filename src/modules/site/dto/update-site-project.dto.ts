import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateSiteProjectDto {
  @ApiProperty({
    description: '标题',
    required: false,
    example: '临床研究项目信息平台',
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({
    description: '副标题',
    required: false,
    example: '智能匹配 · 高效对接 · 全程追踪',
  })
  @IsOptional()
  @IsString()
  subtitle?: string;

  @ApiProperty({
    description: '背景图片URL',
    required: false,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  backgroundImage?: string | null;

  @ApiProperty({
    description: '在研项目数量',
    required: false,
    example: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  activeProjects?: number;

  @ApiProperty({
    description: '筹备中项目数量',
    required: false,
    example: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  preparingProjects?: number;

  @ApiProperty({
    description: '合作机构数量',
    required: false,
    example: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  partnerInstitutions?: number;

  @ApiProperty({
    description: '成功率',
    required: false,
    example: '89%',
  })
  @IsOptional()
  @IsString()
  successRate?: string;
}

