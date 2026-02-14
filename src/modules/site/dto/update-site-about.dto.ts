import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

class SiteAboutStatItemDto {
  @ApiProperty({ description: '标签，如：服务机构' })
  @IsString()
  @MaxLength(50)
  label: string;

  @ApiProperty({ description: '值，如：500+' })
  @IsString()
  @MaxLength(50)
  value: string;

  @ApiPropertyOptional({ description: '排序' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

class SiteAboutValueItemDto {
  @ApiPropertyOptional({ description: '图标（material-symbols 名称）' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string;

  @ApiProperty({ description: '标题' })
  @IsString()
  @MaxLength(50)
  title: string;

  @ApiPropertyOptional({ description: '描述' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ description: '排序' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

class SiteAboutTeamMemberItemDto {
  @ApiProperty({ description: '姓名' })
  @IsString()
  @MaxLength(50)
  name: string;

  @ApiProperty({ description: '角色/职位' })
  @IsString()
  @MaxLength(100)
  role: string;

  @ApiPropertyOptional({ description: '简介' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ description: '头像图片 URL' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  image?: string;

  @ApiPropertyOptional({ description: '排序' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

class SiteAboutMilestoneItemDto {
  @ApiProperty({ description: '年份' })
  @IsString()
  @MaxLength(10)
  year: string;

  @ApiProperty({ description: '事件' })
  @IsString()
  @MaxLength(200)
  event: string;

  @ApiPropertyOptional({ description: '排序' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateSiteAboutDto {
  @ApiProperty({ description: '头图区标题' })
  @IsString()
  @MaxLength(50)
  heroTitle: string;

  @ApiPropertyOptional({ description: '头图区描述' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  heroDescription?: string;

  @ApiProperty({ description: '使命标题' })
  @IsString()
  @MaxLength(50)
  missionTitle: string;

  @ApiPropertyOptional({ description: '使命段落 1' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  missionContent1?: string;

  @ApiPropertyOptional({ description: '使命段落 2' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  missionContent2?: string;

  @ApiProperty({ description: '历程标题' })
  @IsString()
  @MaxLength(50)
  milestonesTitle: string;

  @ApiProperty({ description: '团队标题' })
  @IsString()
  @MaxLength(50)
  teamTitle: string;

  @ApiProperty({ description: '统计数据' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SiteAboutStatItemDto)
  stats: SiteAboutStatItemDto[];

  @ApiProperty({ description: '价值观/优势' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SiteAboutValueItemDto)
  values: SiteAboutValueItemDto[];

  @ApiProperty({ description: '核心团队' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SiteAboutTeamMemberItemDto)
  team: SiteAboutTeamMemberItemDto[];

  @ApiProperty({ description: '发展历程' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SiteAboutMilestoneItemDto)
  milestones: SiteAboutMilestoneItemDto[];
}
