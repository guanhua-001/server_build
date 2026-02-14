import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export enum ProjectAuditStatus {
  DRAFT = 'DRAFT',
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  PUBLISHED = 'PUBLISHED',
  CLOSED = 'CLOSED',
}

export enum ClaimAuditStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

export class QueryProjectDto {
  @ApiPropertyOptional({ description: '页码', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: '每页数量', default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;

  @ApiPropertyOptional({ description: '搜索关键词' })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({ description: '项目状态', enum: ProjectAuditStatus })
  @IsOptional()
  @IsEnum(ProjectAuditStatus)
  status?: ProjectAuditStatus;

  @ApiPropertyOptional({
    description: '项目类型',
    enum: ['DRUG', 'DEVICE', 'OTHER'],
  })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ description: '申办方名称（企业名称）' })
  @IsOptional()
  @IsString()
  companyName?: string;
}

export class QueryProjectClaimDto {
  @ApiPropertyOptional({ description: '页码', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: '每页数量', default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;

  @ApiPropertyOptional({ description: '认领状态', enum: ClaimAuditStatus })
  @IsOptional()
  @IsEnum(ClaimAuditStatus)
  status?: ClaimAuditStatus;

  @ApiPropertyOptional({ description: '项目ID' })
  @IsOptional()
  @IsString()
  projectId?: string;

  @ApiPropertyOptional({ description: '项目名称（搜索）' })
  @IsOptional()
  @IsString()
  projectTitle?: string;

  @ApiPropertyOptional({ description: '申办方名称（搜索）' })
  @IsOptional()
  @IsString()
  companyName?: string;

  @ApiPropertyOptional({ description: '参与机构名称（搜索）' })
  @IsOptional()
  @IsString()
  institutionName?: string;
}

export class AuditProjectDto {
  @ApiPropertyOptional({
    description: '审核状态',
    enum: ['APPROVED', 'REJECTED'],
  })
  @IsString()
  status: 'APPROVED' | 'REJECTED';

  @ApiPropertyOptional({ description: '拒绝原因' })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class AuditClaimDto {
  @ApiPropertyOptional({
    description: '审核状态',
    enum: ['APPROVED', 'REJECTED'],
  })
  @IsString()
  status: 'APPROVED' | 'REJECTED';

  @ApiPropertyOptional({ description: '拒绝原因' })
  @IsOptional()
  @IsString()
  reason?: string;
}
