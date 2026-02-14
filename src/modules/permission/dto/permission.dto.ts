import { IsString, IsOptional, IsEnum, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { PermissionType } from '../../prisma';

// 创建权限DTO
export class CreatePermissionDto {
  @IsOptional()
  @IsString()
  menuId?: string;

  @IsString()
  code: string;

  @IsString()
  name: string;

  @IsEnum(PermissionType)
  type: PermissionType;

  @IsOptional()
  @IsString()
  remark?: string;
}

// 更新权限DTO
export class UpdatePermissionDto {
  @IsOptional()
  @IsString()
  menuId?: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(PermissionType)
  type?: PermissionType;

  @IsOptional()
  @IsString()
  remark?: string;
}

// 查询权限DTO
export class QueryPermissionDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 50;

  @IsOptional()
  @IsString()
  keyword?: string;

  @IsOptional()
  @IsEnum(PermissionType)
  type?: PermissionType;

  @IsOptional()
  @IsString()
  menuId?: string;
}
