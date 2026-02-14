import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { CreateCroInfoDto, UpdateCroInfoDto } from './dto';

@Injectable()
export class CroInfoService {
  constructor(private prisma: PrismaService) {}

  private parseTextArray(raw?: string | null): string[] {
    if (!raw) return [];
    const s = String(raw).trim();
    if (!s) return [];
    if (s.startsWith('[')) {
      try {
        const v = JSON.parse(s);
        if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
      } catch {
        // ignore
      }
    }
    // 兼容单个字符串
    return [s];
  }

  private stringifyTextArray(v?: unknown): string | undefined {
    if (v == null) return undefined;
    if (Array.isArray(v)) return JSON.stringify(v.map((x) => String(x).trim()).filter(Boolean));
    if (typeof v === 'string') return v;
    return undefined;
  }

  private async assertUserType(userId: string) {
    const u = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, userType: true },
    });
    if (!u) throw new NotFoundException('用户不存在');
    if (u.userType !== 'CRO') {
      throw new BadRequestException('当前账号不是CRO机构用户，不能填写CRO机构信息');
    }
  }

  async create(userId: string, createDto: CreateCroInfoDto) {
    await this.assertUserType(userId);
    
    // 验证：需要上传证件
    if (!createDto.businessLicense) {
      throw new BadRequestException('请上传证件');
    }

    // 检查是否已存在
    const existing = await this.prisma.croInfo.findUnique({
      where: { userId },
    });

    if (existing) {
      // 如果已存在，则更新
      return this.update(userId, createDto);
    }

    const { gcpProof, labCert, ...rest } = createDto as any;
    return this.prisma.croInfo.create({
      data: {
        ...rest,
        gcpProof: this.stringifyTextArray(gcpProof),
        labCert: this.stringifyTextArray(labCert),
        userId,
      },
    });
  }

  async findByUserId(userId: string) {
    const croInfo = await this.prisma.croInfo.findUnique({
      where: { userId },
    });

    if (!croInfo) {
      return null;
    }

    return {
      ...croInfo,
      gcpProof: this.parseTextArray((croInfo as any).gcpProof),
      labCert: this.parseTextArray((croInfo as any).labCert),
    };
  }

  async update(userId: string, updateDto: UpdateCroInfoDto) {
    await this.assertUserType(userId);
    // 检查是否存在
    const existing = await this.findByUserId(userId);
    if (!existing) {
      throw new NotFoundException('CRO机构信息不存在');
    }

    // 主体信息必填：避免后续 update 覆盖为 null/空字符串导致数据丢失
    const nextOrganizationName = (updateDto as any)?.organizationName ?? (existing as any)?.organizationName;
    const nextCreditCode = (updateDto as any)?.creditCode ?? (existing as any)?.creditCode;
    const nextContactName = (updateDto as any)?.contactName ?? (existing as any)?.contactName;
    const nextContactPhone = (updateDto as any)?.contactPhone ?? (existing as any)?.contactPhone;
    const nextContactEmail = (updateDto as any)?.contactEmail ?? (existing as any)?.contactEmail;

    if (!String(nextOrganizationName || '').trim()) throw new BadRequestException('机构名称为必填项');
    if (!String(nextCreditCode || '').trim()) throw new BadRequestException('统一社会信用代码为必填项');
    if (!String(nextContactName || '').trim()) throw new BadRequestException('联系人姓名为必填项');
    if (!String(nextContactPhone || '').trim()) throw new BadRequestException('联系电话为必填项');
    if (!String(nextContactEmail || '').trim()) throw new BadRequestException('联系邮箱为必填项');

    // 验证：至少上传营业执照或委托书之一
    const nextBusinessLicense = (updateDto as any)?.businessLicense ?? (existing as any)?.businessLicense;
    if (!nextBusinessLicense) {
      throw new BadRequestException('请上传证件');
    }

    const { gcpProof, labCert, ...rest } = updateDto as any;

    return this.prisma.croInfo.update({
      where: { userId },
      data: {
        ...rest,
        ...(gcpProof !== undefined ? { gcpProof: this.stringifyTextArray(gcpProof) } : {}),
        ...(labCert !== undefined ? { labCert: this.stringifyTextArray(labCert) } : {}),
      },
    });
  }

  async delete(userId: string) {
    const existing = await this.findByUserId(userId);
    if (!existing) {
      throw new NotFoundException('CRO机构信息不存在');
    }

    return this.prisma.croInfo.delete({
      where: { userId },
    });
  }
}

