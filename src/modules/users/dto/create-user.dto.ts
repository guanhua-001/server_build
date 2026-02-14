import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

// 用户类型枚举
export enum UserType {
  MEDICAL_INSTITUTION = 'MEDICAL_INSTITUTION',
  ENTERPRISE = 'ENTERPRISE',
  CRO = 'CRO',
  SMO = 'SMO',
  SINGLE = 'SINGLE',
}

export class CreateUserDto {
  @ApiProperty({ description: '用户邮箱', example: 'user@example.com' })
  @IsEmail({}, { message: '请输入有效的邮箱地址' })
  @IsNotEmpty({ message: '邮箱不能为空' })
  email: string;

  @ApiPropertyOptional({ description: '手机号码', example: '13800138000' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ description: '密码', example: 'password123' })
  @IsString()
  @MinLength(6, { message: '密码长度不能少于6位' })
  @IsNotEmpty({ message: '密码不能为空' })
  password: string;

  @ApiProperty({ description: '用户名', example: '张三' })
  @IsString()
  @IsNotEmpty({ message: '用户名不能为空' })
  name: string;

  @ApiPropertyOptional({ description: '用户类型', enum: UserType })
  @IsOptional()
  @IsEnum(UserType)
  userType?: UserType;
}
