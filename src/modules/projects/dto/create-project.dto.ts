import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsEmail,
  MaxLength,
  ValidateNested,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * 项目附件 DTO（嵌套对象）
 */
export class ProjectAttachmentDto {
  @ApiProperty({ description: '附件访问URL' })
  @IsString()
  @IsNotEmpty()
  url: string;

  @ApiProperty({ description: '附件存储Key' })
  @IsString()
  @IsNotEmpty()
  key: string;

  @ApiProperty({ description: '原始文件名（保留中文等原始名称）' })
  @IsString()
  @IsNotEmpty()
  originalName: string;
}

/**
 * 项目创建/提交 DTO
 * 用于项目需求提交和管理后台创建项目
 */
export class CreateProjectDto {
  // ========== 用户信息（由系统自动填充） ==========
  
  @ApiProperty({ description: '提交用户ID（系统自动填充）', required: false })
  @IsString()
  @IsOptional()
  sponsorId?: string;

  @ApiProperty({ description: '提交用户类型（系统自动填充）', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  submitterType?: string;

  // ========== 基础信息 ==========
  
  @ApiProperty({ description: '项目标题', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(200)
  title?: string;

  @ApiProperty({ description: '项目副标题', required: false })
  @IsString()
  @IsOptional()
  subtitle?: string;

  @ApiProperty({ description: '图标标识', required: false })
  @IsString()
  @IsOptional()
  icon?: string;

  @ApiProperty({ description: '项目描述', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: '项目特点数组', required: false, type: [String] })
  @IsArray()
  @IsOptional()
  features?: string[];

  @ApiProperty({ description: '展示图片URL', required: false })
  @IsString()
  @IsOptional()
  image?: string;

  @ApiProperty({ description: '价格', required: false })
  @IsNumber()
  @IsOptional()
  price?: number;

  @ApiProperty({ description: '排序', required: false, default: 0 })
  @IsNumber()
  @IsOptional()
  @Min(-2147483648, { message: '排序值超出允许范围' })
  @Max(2147483647, { message: '排序值超出允许范围' })
  sortOrder?: number;

  @ApiProperty({ description: '是否上架', required: false, default: false })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  // ========== 项目基本信息 ==========

  @ApiProperty({ description: '项目简介', required: false })
  @IsString()
  @IsOptional()
  introduction?: string;

  @ApiProperty({ description: '试验适应症', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  indications?: string;

  @ApiProperty({ description: '项目进度', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  progress?: string;

  @ApiProperty({ description: '立项时间', required: false })
  @IsDateString()
  @IsOptional()
  establishmentTime?: string;

  @ApiProperty({ description: '试验分类', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(200)
  trialCategory?: string;

  @ApiProperty({ description: '中心数量', required: false })
  @IsNumber()
  @IsOptional()
  @Min(0, { message: '中心数量不能为负数' })
  @Max(2147483647, { message: '中心数量超出允许范围' })
  centerCount?: number;

  // ========== 药物信息 ==========

  @ApiProperty({ description: '药物名称', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(200)
  drugName?: string;

  @ApiProperty({ description: '药物类型', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(200)
  drugType?: string;

  @ApiProperty({ description: '作用机制', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  mechanismOfAction?: string;

  // ========== 研究设计 ==========

  @ApiProperty({ description: '研究类型', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  studyType?: string;

  @ApiProperty({ description: '计划受试者人数', required: false })
  @IsNumber()
  @IsOptional()
  @Min(0, { message: '计划受试者人数不能为负数' })
  @Max(2147483647, { message: '计划受试者人数超出允许范围' })
  plannedSubjects?: number;

  @ApiProperty({ description: '对照组', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  controlGroup?: string;

  @ApiProperty({ description: '主要终点', required: false })
  @IsString()
  @IsOptional()
  primaryEndpoint?: string;

  @ApiProperty({ description: '次要终点', required: false })
  @IsString()
  @IsOptional()
  secondaryEndpoint?: string;

  @ApiProperty({ description: '入选标准', required: false })
  @IsString()
  @IsOptional()
  inclusionCriteria?: string;

  @ApiProperty({ description: '排除标准', required: false })
  @IsString()
  @IsOptional()
  exclusionCriteria?: string;

  @ApiProperty({ description: '机构能力要求', required: false })
  @IsString()
  @IsOptional()
  institutionRequirements?: string;

  // ========== 期望与要求 ==========

  @ApiProperty({ description: '对研究中心的期望', required: false })
  @IsString()
  @IsOptional()
  centerExpectations?: string;

  @ApiProperty({ description: '对研究者基础的期望', required: false })
  @IsString()
  @IsOptional()
  researcherExpectations?: string;

  @ApiProperty({ description: '期望入组速度', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  enrollmentSpeed?: string;

  @ApiProperty({ description: '对入组详情的期望', required: false })
  @IsString()
  @IsOptional()
  enrollmentProgress?: string;

  @ApiProperty({ description: '其他要求', required: false })
  @IsString()
  @IsOptional()
  otherRequirements?: string;

  @ApiProperty({
    description: '入组潜力评估选项数组',
    required: false,
    type: [String],
  })
  @IsArray()
  @IsOptional()
  potentialAssessment?: string[];

  // ========== 联系方式 ==========

  @ApiProperty({ description: '联系人姓名', required: true })
  @IsString()
  @IsNotEmpty({ message: '联系人姓名不能为空' })
  @MaxLength(100)
  contactName: string;

  @ApiProperty({ description: '联系电话', required: true })
  @IsString()
  @IsNotEmpty({ message: '联系电话不能为空' })
  @MaxLength(50)
  contactPhone: string;

  @ApiProperty({ description: '企业名称', required: true })
  @IsString()
  @IsNotEmpty({ message: '企业名称不能为空' })
  @MaxLength(200)
  contactCompanyName: string;

  @ApiProperty({ description: '邮箱', required: true })
  @IsEmail({}, { message: '邮箱格式不正确' })
  @IsNotEmpty({ message: '邮箱不能为空' })
  @MaxLength(100)
  contactEmail: string;

  @ApiProperty({ description: '职务', required: true })
  @IsString()
  @IsNotEmpty({ message: '职务不能为空' })
  @MaxLength(100)
  contactPosition: string;

  // ========== 附件和问卷 ==========

  @ApiProperty({
    description: '附件数组，对象格式 {url, key, originalName}',
    required: false,
    type: [ProjectAttachmentDto],
  })
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ProjectAttachmentDto)
  attachments?: ProjectAttachmentDto[];

  @ApiProperty({ description: '调查问卷', required: false, type: ProjectAttachmentDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ProjectAttachmentDto)
  survey?: ProjectAttachmentDto;
}

