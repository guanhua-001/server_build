import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { CreateServiceDto } from './dto/create-service.dto';

@Injectable()
export class ServicesService {
  constructor(private prisma: PrismaService) {}

  async create(createServiceDto: CreateServiceDto) {
    const { 
      establishmentTime,
      ...rest 
    } = createServiceDto;
    
    const data: any = {
      ...rest,
      // 处理日期字段
      establishmentTime: establishmentTime ? new Date(establishmentTime) : null,
    };
    
    return this.prisma.service.create({
      data,
    });
  }

  async findAll(page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [services, total] = await Promise.all([
      this.prisma.service.findMany({
        where: { isActive: true },
        skip,
        take: limit,
        orderBy: { sortOrder: 'asc' },
      }),
      this.prisma.service.count({ where: { isActive: true } }),
    ]);

    return {
      data: services,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const service = await this.prisma.service.findUnique({
      where: { id },
    });

    if (!service) {
      throw new NotFoundException('服务不存在');
    }

    return service;
  }

  async update(id: string, updateServiceDto: Partial<CreateServiceDto>) {
    const service = await this.prisma.service.findUnique({
      where: { id },
    });

    if (!service) {
      throw new NotFoundException('服务不存在');
    }

    const { 
      establishmentTime,
      ...rest 
    } = updateServiceDto;
    
    const data: any = {
      ...rest,
      // 处理日期字段
      establishmentTime: establishmentTime 
        ? new Date(establishmentTime) 
        : undefined,
    };
    
    // 移除 undefined 字段
    Object.keys(data).forEach(key => {
      if (data[key] === undefined) {
        delete data[key];
      }
    });

    return this.prisma.service.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    const service = await this.prisma.service.findUnique({
      where: { id },
    });

    if (!service) {
      throw new NotFoundException('服务不存在');
    }

    await this.prisma.service.delete({
      where: { id },
    });

    return { message: '服务删除成功' };
  }

  // 获取首页展示的服务
  async getHomeServices(limit = 3) {
    const services = await this.prisma.service.findMany({
      where: { isActive: true },
      take: limit,
      orderBy: { sortOrder: 'asc' },
    });
    return services;
  }

  // 格式化服务数据，将 JSON 字符串转换为数组
  private formatService(service: any) {
    return {
      ...service,
      features: this.parseJsonArray(service.features),
      potentialAssessment: this.parseJsonArray(service.potentialAssessment),
      attachments: this.parseJsonArray(service.attachments),
    };
  }

  // 解析 JSON 数组字符串
  private parseJsonArray(value: string | null | undefined): string[] {
    if (!value) return [];
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      // 如果不是 JSON，尝试按逗号分割（兼容旧数据）
      return value.split(',').filter(Boolean);
    }
  }

  // ==================== Admin 管理方法 ====================

  // 获取所有服务（包括未激活的，用于管理后台）
  async findAllForAdmin(page = 1, limit = 10, isActive?: boolean) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    const [services, total] = await Promise.all([
      this.prisma.service.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.service.count({ where }),
    ]);

    return {
      data: services.map((s) => this.formatService(s)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // 审核通过（上架）
  async approve(id: string) {
    const service = await this.prisma.service.findUnique({
      where: { id },
    });

    if (!service) {
      throw new NotFoundException('服务不存在');
    }

    return this.prisma.service.update({
      where: { id },
      data: { isActive: true },
    });
  }

  // 下架
  async deactivate(id: string) {
    const service = await this.prisma.service.findUnique({
      where: { id },
    });

    if (!service) {
      throw new NotFoundException('服务不存在');
    }

    return this.prisma.service.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
