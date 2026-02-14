import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEmail, IsOptional, IsString } from 'class-validator';

export class CreateCroInfoDto {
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

  @ApiPropertyOptional({ description: '营业执照文件名（与委托书二选一）' })
  @IsString()
  @IsOptional()
  businessLicense?: string;

  @ApiPropertyOptional({ description: '委托书文件名（与营业执照二选一）' })
  @IsString()
  @IsOptional()
  authorizationLetter?: string;

  @ApiPropertyOptional({ description: 'GCP 合规证明（文件URL/Key数组）' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  gcpProof?: string[];

  @ApiPropertyOptional({ description: '实验室/研究资质（文件URL/Key数组）' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  labCert?: string[];

  @ApiPropertyOptional({ description: '临床阶段范围' })
  @IsString()
  @IsOptional()
  clinicalStages?: string;

  @ApiPropertyOptional({ description: '治疗领域' })
  @IsString()
  @IsOptional()
  therapeuticAreas?: string;

  @ApiPropertyOptional({ description: '项目案例与注册结果' })
  @IsString()
  @IsOptional()
  projectRecords?: string;
}

