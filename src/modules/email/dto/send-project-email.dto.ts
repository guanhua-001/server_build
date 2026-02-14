import { IsString, IsEmail, IsOptional, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SendProjectEmailDto {
  @ApiProperty({ description: '项目ID', example: 'uuid' })
  @IsString()
  @IsNotEmpty()
  projectId: string;

  @ApiProperty({ description: '申请者邮箱', example: 'applicant@example.com' })
  @IsEmail()
  @IsNotEmpty()
  applicantEmail: string;

  @ApiPropertyOptional({ description: '申请者姓名', example: '张三' })
  @IsString()
  @IsOptional()
  applicantName?: string;

  @ApiPropertyOptional({ description: '申请者电话', example: '13800138000' })
  @IsString()
  @IsOptional()
  applicantPhone?: string;

  @ApiPropertyOptional({ description: '申请者公司/机构', example: 'XX医院' })
  @IsString()
  @IsOptional()
  applicantCompany?: string;
}

