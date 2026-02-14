import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional } from 'class-validator';

export class CreateCompanyInfoDto {
  @ApiProperty({ description: '企业全称' })
  @IsString()
  companyName: string;

  @ApiPropertyOptional({ description: '统一社会信用代码' })
  @IsString()
  @IsOptional()
  creditCode?: string;

  @ApiPropertyOptional({ description: '法定代表人' })
  @IsString()
  @IsOptional()
  legalPerson?: string;

  @ApiPropertyOptional({ description: '注册资本' })
  @IsString()
  @IsOptional()
  registeredCapital?: string;

  @ApiPropertyOptional({ description: '成立日期' })
  @IsString()
  @IsOptional()
  establishmentDate?: string;

  @ApiPropertyOptional({ description: '经营范围' })
  @IsString()
  @IsOptional()
  businessScope?: string;

  @ApiPropertyOptional({ description: '注册地址' })
  @IsString()
  @IsOptional()
  registeredAddress?: string;

  @ApiPropertyOptional({ description: '办公地址' })
  @IsString()
  @IsOptional()
  officeAddress?: string;

  @ApiPropertyOptional({ description: '联系人姓名' })
  @IsString()
  @IsOptional()
  contactName?: string;

  @ApiPropertyOptional({ description: '联系电话' })
  @IsString()
  @IsOptional()
  contactPhone?: string;

  @ApiPropertyOptional({ description: '联系邮箱' })
  @IsString()
  @IsOptional()
  contactEmail?: string;

  @ApiPropertyOptional({ description: '营业执照文件名（与委托书二选一）' })
  @IsString()
  @IsOptional()
  businessLicense?: string;

  @ApiPropertyOptional({ description: '委托书文件名（与营业执照二选一）' })
  @IsString()
  @IsOptional()
  authorizationLetter?: string;

  @ApiPropertyOptional({ description: '组织机构代码证文件名' })
  @IsString()
  @IsOptional()
  organizationCode?: string;

  @ApiPropertyOptional({ description: '税务登记证文件名' })
  @IsString()
  @IsOptional()
  taxRegistration?: string;

  @ApiPropertyOptional({ description: '主营业务' })
  @IsString()
  @IsOptional()
  mainBusiness?: string;

  @ApiPropertyOptional({ description: '产品/服务' })
  @IsString()
  @IsOptional()
  productServices?: string;

  @ApiPropertyOptional({ description: '目标市场' })
  @IsString()
  @IsOptional()
  targetMarket?: string;
}

