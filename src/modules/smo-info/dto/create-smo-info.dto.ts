import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEmail, IsOptional, IsString } from 'class-validator';

export class CreateSmoInfoDto {
  @ApiProperty({ description: '机构名称' })
  @IsString()
  organizationName: string;

  @ApiProperty({ description: '统一社会信用代码' })
  @IsString()
  creditCode: string;

  @ApiProperty({ description: '联系人姓名' })
  @IsString()
  contactName: string;

  @ApiProperty({ description: '联系电话' })
  @IsString()
  contactPhone: string;

  @ApiProperty({ description: '联系邮箱' })
  @IsEmail()
  contactEmail: string;

  @ApiPropertyOptional({ description: '营业执照（文件URL/Key数组，与委托书二选一）' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  businessLicense?: string[];

  @ApiPropertyOptional({ description: '委托书（文件URL/Key数组，与营业执照二选一）' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  authorizationLetter?: string[];

  @ApiPropertyOptional({ description: '相关资质证明文件名' })
  @IsString()
  @IsOptional()
  qualifications?: string;

  @ApiPropertyOptional({ description: '服务范围' })
  @IsString()
  @IsOptional()
  serviceScope?: string;

  @ApiPropertyOptional({ description: '服务区域' })
  @IsString()
  @IsOptional()
  serviceRegions?: string;

  @ApiPropertyOptional({ description: '合作机构' })
  @IsString()
  @IsOptional()
  cooperativeInstitutions?: string;

  @ApiPropertyOptional({ description: '团队规模' })
  @IsString()
  @IsOptional()
  teamSize?: string;

  @ApiPropertyOptional({ description: '专业背景' })
  @IsString()
  @IsOptional()
  professionalBackground?: string;

  @ApiPropertyOptional({ description: '案例记录' })
  @IsString()
  @IsOptional()
  caseRecords?: string;
}

