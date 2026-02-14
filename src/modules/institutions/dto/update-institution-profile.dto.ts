import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { InstitutionLevel } from './create-institution.dto';

/**
 * 机构资料页（/member/institution）保存用 DTO
 *
 * 说明：
 * - 结构化字段直接落 Institution 表
 * - 其它页面字段统一塞入 extraJson（字符串化 JSON），后端不做强 schema 约束
 */
export class UpdateInstitutionProfileDto {
  @ApiPropertyOptional({ description: '机构名称（默认取用户名称）' })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  name?: string;

  @ApiPropertyOptional({ description: '英文名称' })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  englishName?: string;

  @ApiPropertyOptional({ description: '省份地区' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  region?: string;

  @ApiPropertyOptional({ description: '城市' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  city?: string;

  @ApiPropertyOptional({ description: '机构等级', enum: InstitutionLevel })
  @IsOptional()
  @IsEnum(InstitutionLevel)
  level?: InstitutionLevel;

  @ApiPropertyOptional({ description: '机构Logo URL' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  logo?: string;

  @ApiPropertyOptional({ description: '机构简介' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: '联系电话' })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  phone?: string;

  @ApiPropertyOptional({ description: '邮箱' })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  email?: string;

  @ApiPropertyOptional({ description: '地址' })
  @IsOptional()
  @IsString()
  address?: string;

  // ==================== 基本信息（机构流程） ====================

  @ApiPropertyOptional({ description: '前期调研沟通所需工作日' })
  @IsOptional()
  @IsString()
  preSurveyDays?: string;

  @ApiPropertyOptional({ description: '立项所需时间' })
  @IsOptional()
  @IsString()
  approvalDays?: string;

  @ApiPropertyOptional({ description: '伦理审批所需时间' })
  @IsOptional()
  @IsString()
  ethicsDays?: string;

  @ApiPropertyOptional({ description: '合同签署所需时间' })
  @IsOptional()
  @IsString()
  contractDays?: string;

  @ApiPropertyOptional({ description: '遗传办审批所需时间' })
  @IsOptional()
  @IsString()
  geneticDays?: string;

  @ApiPropertyOptional({ description: '启动会所需时间' })
  @IsOptional()
  @IsString()
  launchDays?: string;

  @ApiPropertyOptional({ description: '立项、伦理、合同能否同时进行' })
  @IsOptional()
  @IsBoolean()
  parallelProcess?: boolean;

  @ApiPropertyOptional({ description: '开展项目类型（字符串数组）' })
  @IsOptional()
  @IsArray()
  projectTypes?: string[];

  @ApiPropertyOptional({ description: '管理范畴（字符串数组）' })
  @IsOptional()
  @IsArray()
  managementScope?: string[];

  @ApiPropertyOptional({ description: '所属联盟' })
  @IsOptional()
  @IsString()
  alliance?: string;

  @ApiPropertyOptional({ description: '专业标签（字符串数组）' })
  @IsOptional()
  @IsArray()
  tags?: string[];

  @ApiPropertyOptional({ description: '别名（字符串数组）' })
  @IsOptional()
  @IsArray()
  aliases?: string[];

  // ==================== 联系信息补充 ====================

  @ApiPropertyOptional({ description: '传真' })
  @IsOptional()
  @IsString()
  fax?: string;

  @ApiPropertyOptional({ description: '接待时间' })
  @IsOptional()
  @IsString()
  workTime?: string;

  // ==================== 备案信息 ====================

  @ApiPropertyOptional({ description: '药物临床试验机构备案号' })
  @IsOptional()
  @IsString()
  drugFiling?: string;

  @ApiPropertyOptional({ description: '医疗器械临床试验机构备案号' })
  @IsOptional()
  @IsString()
  deviceFiling?: string;

  @ApiPropertyOptional({ description: '首次认证时间' })
  @IsOptional()
  @IsString()
  certDate?: string;

  @ApiPropertyOptional({ description: '器械机构备案时间' })
  @IsOptional()
  @IsString()
  deviceFilingDate?: string;

  // ==================== 伦理委员会信息 ====================

  @ApiPropertyOptional({ description: '伦理会议时间' })
  @IsOptional()
  @IsString()
  ethicsMeetingSchedule?: string;

  @ApiPropertyOptional({ description: '资料提交截止时间' })
  @IsOptional()
  @IsString()
  ethicsSubmitDeadline?: string;

  @ApiPropertyOptional({ description: '是否支持快速审查' })
  @IsOptional()
  @IsBoolean()
  ethicsFastTrack?: boolean;

  @ApiPropertyOptional({ description: '是否支持伦理互认' })
  @IsOptional()
  @IsBoolean()
  ethicsRecognition?: boolean;

  @ApiPropertyOptional({ description: '伦理召开频率' })
  @IsOptional()
  @IsString()
  ethicsMeetingFrequency?: string;

  @ApiPropertyOptional({ description: '伦理上会形式' })
  @IsOptional()
  @IsString()
  ethicsMeetingForm?: string;

  @ApiPropertyOptional({ description: '伦理审查费用' })
  @IsOptional()
  @IsString()
  ethicsReviewFee?: string;

  @ApiPropertyOptional({ description: '相关政策（标签数组）' })
  @IsOptional()
  @IsArray()
  ethicsRelatedPolicies?: string[];

  @ApiPropertyOptional({ description: '伦理审查及受理流程（长文本/富文本）' })
  @IsOptional()
  @IsString()
  ethicsProcessContent?: string;

  @ApiPropertyOptional({ description: '伦理递交资料清单及附件（长文本/富文本）' })
  @IsOptional()
  @IsString()
  ethicsMaterialsContent?: string;

  @ApiPropertyOptional({ description: '伦理电话' })
  @IsOptional()
  @IsString()
  ethicsPhone?: string;

  @ApiPropertyOptional({ description: '伦理传真' })
  @IsOptional()
  @IsString()
  ethicsFax?: string;

  @ApiPropertyOptional({ description: '伦理邮箱' })
  @IsOptional()
  @IsString()
  ethicsEmail?: string;

  @ApiPropertyOptional({ description: '接待时间' })
  @IsOptional()
  @IsString()
  ethicsWorkTime?: string;

  @ApiPropertyOptional({ description: '伦理网址' })
  @IsOptional()
  @IsString()
  ethicsWebsite?: string;

  @ApiPropertyOptional({ description: '所在省市（如：江西新余）' })
  @IsOptional()
  @IsString()
  ethicsRegionCity?: string;

  @ApiPropertyOptional({ description: '详细地址' })
  @IsOptional()
  @IsString()
  ethicsDetailAddress?: string;

  // ==================== 优惠政策 ====================

  @ApiPropertyOptional({ description: '优惠政策内容（可存纯文本/富文本HTML）' })
  @IsOptional()
  @IsString()
  policyContent?: string;

  @ApiPropertyOptional({ description: '优惠政策附件（URL/Key 数组）' })
  @IsOptional()
  @IsArray()
  policyFiles?: any[];

  @ApiPropertyOptional({
    description: '扩展信息 JSON 字符串（用于回显 member/institution 页面字段）',
    example:
      '{"phase1BeWard":{"startType":"Ⅰ期/BE","startYearMonth":"2026-01","observeBeds":"40","facilityImages":[{"name":"护士站","url":"https://example.com/a.jpg","key":"images/institutions/phase1be-ward/a.jpg","originalName":"护士站.jpg"}]}}',
  })
  @IsOptional()
  @IsString()
  extraJson?: string;
}


