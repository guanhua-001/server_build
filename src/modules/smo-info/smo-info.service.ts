import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { CreateSmoInfoDto, UpdateSmoInfoDto } from './dto';

@Injectable()
export class SmoInfoService {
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
    // 兼容旧数据：单个字符串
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
    if (u.userType !== 'SMO') {
      throw new BadRequestException('当前账号不是SMO机构用户，不能填写SMO机构信息');
    }
  }

  async create(userId: string, createDto: CreateSmoInfoDto) {
    await this.assertUserType(userId);
    
    // 验证：需要上传证件
    if (!createDto.businessLicense || (Array.isArray(createDto.businessLicense) && createDto.businessLicense.length === 0)) {
      throw new BadRequestException('请上传证件');
    }

    // 检查是否已存在
    const existing = await this.prisma.smoInfo.findUnique({
      where: { userId },
    });

    if (existing) {
      // 如果已存在，则更新
      return this.update(userId, createDto);
    }

    const { businessLicense, authorizationLetter, ...rest } = createDto as any;
    return this.prisma.smoInfo.create({
      data: {
        ...rest,
        businessLicense: this.stringifyTextArray(businessLicense),
        authorizationLetter: this.stringifyTextArray(authorizationLetter),
        userId,
      },
    });
  }

  async findByUserId(userId: string) {
    const smoInfo = await this.prisma.smoInfo.findUnique({
      where: { userId },
    });

    if (!smoInfo) {
      return null;
    }

    return {
      ...smoInfo,
      businessLicense: this.parseTextArray((smoInfo as any).businessLicense),
      authorizationLetter: this.parseTextArray((smoInfo as any).authorizationLetter || null),
    };
  }

  async update(userId: string, updateDto: UpdateSmoInfoDto) {
    await this.assertUserType(userId);
    // 检查是否存在
    const existing = await this.findByUserId(userId);
    if (!existing) {
      throw new NotFoundException('SMO机构信息不存在');
    }

    // 基本信息必填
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
    if (!nextBusinessLicense || (Array.isArray(nextBusinessLicense) && nextBusinessLicense.length === 0)) {
      throw new BadRequestException('请上传证件');
    }

    const { businessLicense, authorizationLetter, ...rest } = updateDto as any;
    return this.prisma.smoInfo.update({
      where: { userId },
      data: {
        ...rest,
        ...(businessLicense !== undefined
          ? { businessLicense: this.stringifyTextArray(businessLicense) }
          : {}),
        ...(authorizationLetter !== undefined
          ? { authorizationLetter: this.stringifyTextArray(authorizationLetter) }
          : {}),
      },
    });
  }

  async delete(userId: string) {
    const existing = await this.findByUserId(userId);
    if (!existing) {
      throw new NotFoundException('SMO机构信息不存在');
    }

    return this.prisma.smoInfo.delete({
      where: { userId },
    });
  }
}

