import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export enum InstitutionLevel {
  LEVEL_3A = 'LEVEL_3A',
  LEVEL_3B = 'LEVEL_3B',
  LEVEL_2A = 'LEVEL_2A',
  LEVEL_2B = 'LEVEL_2B',
  OTHER = 'OTHER',
}

export class CreateInstitutionDto {
  @ApiPropertyOptional({ description: '机构名称', example: '北京协和医院' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: '英文名称',
    example: 'Peking Union Medical College Hospital',
  })
  @IsOptional()
  @IsString()
  englishName?: string;

  @ApiPropertyOptional({
    description: '机构等级',
    enum: InstitutionLevel,
    example: InstitutionLevel.LEVEL_3A,
  })
  @IsOptional()
  @IsEnum(InstitutionLevel)
  level?: InstitutionLevel;

  @ApiProperty({ description: '省份地区', example: '北京' })
  @IsString()
  @IsNotEmpty({ message: '省份地区不能为空' })
  region: string;

  @ApiPropertyOptional({ description: '城市', example: '北京市' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ description: '图标', example: 'domain' })
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiPropertyOptional({ description: 'Logo URL' })
  @IsOptional()
  @IsString()
  logo?: string;

  @ApiPropertyOptional({ description: '机构简介' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: '专业标签',
    type: String,
    example: 'Oncology,Immunology',
  })
  @IsOptional()
  @IsString()
  tags?: string;

  @ApiPropertyOptional({ description: '所属联盟' })
  @IsOptional()
  @IsString()
  alliance?: string;

  // 联系信息
  @ApiPropertyOptional({ description: '联系电话' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ description: '传真' })
  @IsOptional()
  @IsString()
  fax?: string;

  @ApiPropertyOptional({ description: '邮箱' })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ description: '接待时间', example: '周一至周五' })
  @IsOptional()
  @IsString()
  workTime?: string;

  @ApiPropertyOptional({ description: '地址' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: '别名', type: String })
  @IsOptional()
  @IsString()
  aliases?: string;

  // 基本信息
  @ApiPropertyOptional({ description: '前期调研所需工作日' })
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

  @ApiPropertyOptional({ description: '开展项目类型', type: String })
  @IsOptional()
  @IsString()
  projectTypes?: string;

  @ApiPropertyOptional({ description: '管理范畴', type: String })
  @IsOptional()
  @IsString()
  managementScope?: string;

  // 备案信息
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

  // 伦理委员会信息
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
}
