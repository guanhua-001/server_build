import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  IsOptional,
  IsArray,
} from 'class-validator';

export class AdminLoginDto {
  @ApiProperty({ description: '管理员账号', example: 'admin' })
  @IsString()
  @IsNotEmpty({ message: '账号不能为空' })
  username: string;

  @ApiProperty({ description: '密码', example: 'admin123' })
  @IsString()
  @MinLength(6, { message: '密码长度不能少于6位' })
  @IsNotEmpty({ message: '密码不能为空' })
  password: string;

  @ApiProperty({ description: '图形验证码 Token' })
  @IsString()
  @IsNotEmpty({ message: '验证码Token不能为空' })
  captchaToken: string;

  @ApiProperty({ description: '图形验证码内容' })
  @IsString()
  @IsNotEmpty({ message: '验证码不能为空' })
  captchaCode: string;
}

export class CreateAdminDto {
  @ApiProperty({ description: '登录账号' })
  @IsString()
  @IsNotEmpty({ message: '账号不能为空' })
  username: string;

  @ApiProperty({ description: '密码' })
  @IsString()
  @MinLength(6, { message: '密码长度不能少于6位' })
  @IsNotEmpty({ message: '密码不能为空' })
  password: string;

  @ApiProperty({ description: '姓名' })
  @IsString()
  @IsNotEmpty({ message: '姓名不能为空' })
  name: string;

  @ApiProperty({ description: '邮箱', required: false })
  @IsOptional()
  @IsEmail({}, { message: '请输入有效的邮箱地址' })
  email?: string;

  @ApiProperty({ description: '角色', required: false })
  @IsOptional()
  @IsString()
  role?: string;

  @ApiProperty({ description: '权限列表', required: false })
  @IsOptional()
  @IsArray()
  permissions?: string[];
}

export class UpdateAdminProfileDto {
  @ApiProperty({ description: '登录账号', required: false })
  @IsOptional()
  @IsString()
  username?: string;

  @ApiProperty({ description: '姓名', required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ description: '邮箱', required: false })
  @IsOptional()
  @IsEmail({}, { message: '请输入有效的邮箱地址' })
  email?: string;
}
