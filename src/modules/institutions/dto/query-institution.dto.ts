import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEnum, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

export enum TrialCategory {
  SAFETY = 'SAFETY',
  EFFICACY = 'EFFICACY',
  SAFETY_EFFICACY = 'SAFETY_EFFICACY',
  BE_BA = 'BE_BA',
  PK_PD = 'PK_PD',
  OTHER = 'OTHER',
}

export enum TrialScope {
  DOMESTIC = 'DOMESTIC',
  INTERNATIONAL = 'INTERNATIONAL',
  NK = 'NK',
}

export enum TrialPhase {
  PHASE_1 = 'PHASE_1',
  PHASE_2 = 'PHASE_2',
  PHASE_3 = 'PHASE_3',
  PHASE_4 = 'PHASE_4',
  OTHER = 'OTHER',
}

export enum TrialStatus {
  NOT_RECRUITING = 'NOT_RECRUITING',
  RECRUITING = 'RECRUITING',
  RECRUIT_COMPLETED = 'RECRUIT_COMPLETED',
  COMPLETED = 'COMPLETED',
  SUSPENDED = 'SUSPENDED',
  TERMINATED = 'TERMINATED',
}

export enum SubjectType {
  HEALTHY = 'HEALTHY',
  PATIENT = 'PATIENT',
}

export class QueryInstitutionDto {
  @ApiPropertyOptional({ description: '页码', example: 1 })
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  page?: number = 1;

  @ApiPropertyOptional({ description: '每页数量', example: 10 })
  @IsOptional()
  @Transform(({ value }) => parseInt(value, 10))
  limit?: number = 10;

  @ApiPropertyOptional({ description: '省份地区', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  regions?: string[];

  @ApiPropertyOptional({ description: '机构类型', type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  institutionTypes?: string[];

  @ApiPropertyOptional({
    description: '试验分类',
    type: [String],
    enum: TrialCategory,
  })
  @IsOptional()
  @IsArray()
  @IsEnum(TrialCategory, { each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  trialCategories?: TrialCategory[];

  @ApiPropertyOptional({
    description: '试验范围',
    type: [String],
    enum: TrialScope,
  })
  @IsOptional()
  @IsArray()
  @IsEnum(TrialScope, { each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  trialScopes?: TrialScope[];

  @ApiPropertyOptional({
    description: '试验分期',
    type: [String],
    enum: TrialPhase,
  })
  @IsOptional()
  @IsArray()
  @IsEnum(TrialPhase, { each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  trialPhases?: TrialPhase[];

  @ApiPropertyOptional({
    description: '试验状态',
    type: [String],
    enum: TrialStatus,
  })
  @IsOptional()
  @IsArray()
  @IsEnum(TrialStatus, { each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  trialStatuses?: TrialStatus[];

  @ApiPropertyOptional({
    description: '受试者类型',
    type: [String],
    enum: SubjectType,
  })
  @IsOptional()
  @IsArray()
  @IsEnum(SubjectType, { each: true })
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  subjectTypes?: SubjectType[];

  @ApiPropertyOptional({ description: '机构名称关键词' })
  @IsOptional()
  @IsString()
  institutionName?: string;

  @ApiPropertyOptional({ description: '关键词（全文模糊匹配：名称/英文名/地址/标签/开展项目等）' })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({ description: '病房床位数' })
  @IsOptional()
  @IsString()
  bedCount?: string;

  @ApiPropertyOptional({ description: '药物名称' })
  @IsOptional()
  @IsString()
  drugName?: string;

  @ApiPropertyOptional({ description: '适应症' })
  @IsOptional()
  @IsString()
  indication?: string;

  @ApiPropertyOptional({ description: '申请人' })
  @IsOptional()
  @IsString()
  applicant?: string;

  @ApiPropertyOptional({ description: '主要研究者' })
  @IsOptional()
  @IsString()
  investigator?: string;

  @ApiPropertyOptional({
    description: '排序字段',
    example: 'projectCount',
  })
  @IsOptional()
  @IsString()
  sortBy?: string = 'projectCount';

  @ApiPropertyOptional({ description: '排序方向', example: 'desc' })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';

  @ApiPropertyOptional({ description: '地区（单个）' })
  @IsOptional()
  @IsString()
  region?: string;

  @ApiPropertyOptional({ description: '是否发布' })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return undefined;
  })
  isPublished?: boolean;
}
