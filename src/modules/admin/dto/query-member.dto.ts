import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export enum MemberAuditStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export class QueryMemberDto {
  @ApiPropertyOptional({ description: '页码', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: '每页数量', default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;

  @ApiPropertyOptional({ description: '搜索关键词（姓名/邮箱/手机号）' })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({
    description: '用户类型',
    enum: ['MEDICAL_INSTITUTION', 'ENTERPRISE', 'CRO', 'SMO', 'SINGLE'],
  })
  @IsOptional()
  @IsString()
  userType?: string;

  @ApiPropertyOptional({
    description: '用户状态',
    enum: ['ACTIVE', 'INACTIVE', 'BANNED'],
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ description: '审核状态', enum: MemberAuditStatus })
  @IsOptional()
  @IsEnum(MemberAuditStatus)
  auditStatus?: MemberAuditStatus;
}

export class AuditMemberDto {
  @ApiPropertyOptional({
    description: '审核状态',
    enum: ['APPROVED', 'REJECTED'],
  })
  @IsString()
  status: 'APPROVED' | 'REJECTED';

  @ApiPropertyOptional({ description: '拒绝原因' })
  @IsOptional()
  @IsString()
  reason?: string;
}
