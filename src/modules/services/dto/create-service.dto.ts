import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateServiceDto {
  // ========== 基础服务信息 ==========
  @ApiPropertyOptional({ description: '服务标题' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ description: '服务副标题' })
  @IsOptional()
  @IsString()
  subtitle?: string;

  @ApiPropertyOptional({ description: '图标名称' })
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiPropertyOptional({ description: '服务描述' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: '服务特点（数组）' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];

  @ApiPropertyOptional({ description: '封面图片URL' })
  @IsOptional()
  @IsString()
  image?: string;

  @ApiPropertyOptional({ description: '价格' })
  @IsOptional()
  @IsNumber()
  price?: number;

  @ApiPropertyOptional({ description: '排序序号' })
  @IsOptional()
  @IsNumber()
  sortOrder?: number;

  @ApiPropertyOptional({ description: '是否启用', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  // ========== 项目基本信息 ==========
  @ApiPropertyOptional({ description: '项目简介' })
  @IsOptional()
  @IsString()
  introduction?: string;

  @ApiPropertyOptional({ description: '项目适应症' })
  @IsOptional()
  @IsString()
  indications?: string;

  @ApiPropertyOptional({ 
    description: '项目进展',
    enum: ['筹备中', '伦理审批中', '准备启动', '招募中', '进行中']
  })
  @IsOptional()
  @IsString()
  progress?: string;

  @ApiPropertyOptional({ description: '与机构立项时间' })
  @IsOptional()
  @IsDateString()
  establishmentTime?: string;

  @ApiPropertyOptional({ description: '试验类别' })
  @IsOptional()
  @IsString()
  trialCategory?: string;

  @ApiPropertyOptional({ description: '需要中心数' })
  @IsOptional()
  @IsNumber()
  centerCount?: number;

  // ========== 期望与要求 ==========
  @ApiPropertyOptional({ description: '对研究中心的期望' })
  @IsOptional()
  @IsString()
  centerExpectations?: string;

  @ApiPropertyOptional({ description: '对研究者基础的期望' })
  @IsOptional()
  @IsString()
  researcherExpectations?: string;

  @ApiPropertyOptional({ description: '入组速度期望' })
  @IsOptional()
  @IsString()
  enrollmentSpeed?: string;

  @ApiPropertyOptional({ description: '对入组详情的期望' })
  @IsOptional()
  @IsString()
  enrollmentProgress?: string;

  @ApiPropertyOptional({ description: '其他要求' })
  @IsOptional()
  @IsString()
  otherRequirements?: string;

  @ApiPropertyOptional({ description: '入组潜力评估选项（数组）' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  potentialAssessment?: string[];

  // ========== 联系方式 ==========
  @ApiProperty({ description: '联系人姓名（必填）' })
  @IsString()
  @IsNotEmpty({ message: '联系人姓名不能为空' })
  contactName: string;

  @ApiProperty({ description: '联系电话（必填）' })
  @IsString()
  @IsNotEmpty({ message: '联系电话不能为空' })
  contactPhone: string;

  @ApiProperty({ description: '企业名称（必填）' })
  @IsString()
  @IsNotEmpty({ message: '企业名称不能为空' })
  contactCompanyName: string;

  @ApiProperty({ description: '邮箱（必填）' })
  @IsEmail({}, { message: '邮箱格式不正确' })
  @IsNotEmpty({ message: '邮箱不能为空' })
  contactEmail: string;

  @ApiProperty({ description: '职务（必填）' })
  @IsString()
  @IsNotEmpty({ message: '职务不能为空' })
  contactPosition: string;

  // ========== 附件和问卷 ==========
  @ApiPropertyOptional({ description: '附件URL数组' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachments?: string[];

  @ApiPropertyOptional({ description: '调查问卷URL' })
  @IsOptional()
  @IsString()
  survey?: string;
}
