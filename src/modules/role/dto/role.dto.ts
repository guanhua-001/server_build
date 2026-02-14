import {
  IsString,
  IsOptional,
  IsBoolean,
  IsInt,
  Min,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';

// 创建角色DTO
export class CreateRoleDto {
  @IsString()
  code: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}

// 更新角色DTO
export class UpdateRoleDto {
  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}

// 查询角色DTO
export class QueryRoleDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 20;

  @IsOptional()
  @IsString()
  keyword?: string;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isEnabled?: boolean;
}

// 分配菜单DTO
export class AssignMenusDto {
  @IsArray()
  @IsString({ each: true })
  menuIds: string[];
}

// 分配权限DTO
export class AssignPermissionsDto {
  @IsArray()
  @IsString({ each: true })
  permissionIds: string[];
}

// 迁移角色关联管理员 DTO（删除前置）
export class ReassignRoleAdminsDto {
  @IsString()
  targetRoleId: string;
}
