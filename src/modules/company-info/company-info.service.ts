import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { CreateCompanyInfoDto, UpdateCompanyInfoDto } from './dto';

@Injectable()
export class CompanyInfoService {
  constructor(private prisma: PrismaService) {}

  private async assertUserType(userId: string) {
    const u = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, userType: true },
    });
    if (!u) throw new NotFoundException('用户不存在');
    if (u.userType !== 'ENTERPRISE') {
      throw new BadRequestException('当前账号不是企业用户，不能填写企业信息');
    }
  }

  async create(userId: string, createDto: CreateCompanyInfoDto) {
    await this.assertUserType(userId);

    // 验证：需要上传证件
    if (!createDto.businessLicense && !createDto.authorizationLetter) {
      throw new BadRequestException('请上传证件');
    }

    // 检查是否已存在
    const existing = await this.prisma.companyInfo.findUnique({
      where: { userId },
    });

    if (existing) {
      // 如果已存在，则更新
      return this.update(userId, createDto);
    }

    return this.prisma.companyInfo.create({
      data: {
        ...createDto,
        userId,
      },
    });
  }

  async findByUserId(userId: string) {
    const companyInfo = await this.prisma.companyInfo.findUnique({
      where: { userId },
    });

    if (!companyInfo) {
      return null;
    }

    return companyInfo;
  }

  async update(userId: string, updateDto: UpdateCompanyInfoDto) {
    await this.assertUserType(userId);
    // 检查是否存在
    const existing = await this.findByUserId(userId);
    if (!existing) {
      throw new NotFoundException('企业信息不存在');
    }

    // 验证：需要上传证件
    const nextBusinessLicense = updateDto.businessLicense ?? (existing as any).businessLicense;
    const nextAuthorizationLetter = updateDto.authorizationLetter ?? (existing as any).authorizationLetter;
    if (!nextBusinessLicense && !nextAuthorizationLetter) {
      throw new BadRequestException('请上传证件');
    }

    return this.prisma.companyInfo.update({
      where: { userId },
      data: updateDto,
    });
  }

  async delete(userId: string) {
    const existing = await this.findByUserId(userId);
    if (!existing) {
      throw new NotFoundException('企业信息不存在');
    }

    return this.prisma.companyInfo.delete({
      where: { userId },
    });
  }
}

