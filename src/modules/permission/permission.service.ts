import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma, PrismaService, PermissionType } from '../prisma';
import {
  CreatePermissionDto,
  UpdatePermissionDto,
  QueryPermissionDto,
} from './dto';

@Injectable()
export class PermissionService {
  constructor(private prisma: PrismaService) {}

  /**
   * 创建权限
   */
  async create(dto: CreatePermissionDto) {
    // 如果有菜单ID，检查菜单是否存在
    if (dto.menuId) {
      const menu = await this.prisma.systemMenu.findUnique({
        where: { id: dto.menuId },
      });
      if (!menu) {
        throw new NotFoundException('菜单不存在');
      }
    }

    // 检查权限代码是否重复
    const existingPermission = await this.prisma.systemPermission.findUnique({
      where: { code: dto.code },
    });

    if (existingPermission) {
      throw new ConflictException('权限代码已存在');
    }

    return this.prisma.systemPermission.create({
      data: dto,
    });
  }

  /**
   * 更新权限
   */
  async update(id: string, dto: UpdatePermissionDto) {
    // 检查权限是否存在
    const permission = await this.prisma.systemPermission.findUnique({
      where: { id },
    });

    if (!permission) {
      throw new NotFoundException('权限不存在');
    }

    // 如果修改菜单ID，检查菜单是否存在
    if (dto.menuId) {
      const menu = await this.prisma.systemMenu.findUnique({
        where: { id: dto.menuId },
      });
      if (!menu) {
        throw new NotFoundException('菜单不存在');
      }
    }

    // 检查权限代码是否重复（排除自己）
    if (dto.code) {
      const existingPermission = await this.prisma.systemPermission.findFirst({
        where: {
          code: dto.code,
          id: { not: id },
        },
      });

      if (existingPermission) {
        throw new ConflictException('权限代码已存在');
      }
    }

    return this.prisma.systemPermission.update({
      where: { id },
      data: dto,
    });
  }

  /**
   * 删除权限
   */
  async delete(id: string) {
    // 检查权限是否存在
    const permission = await this.prisma.systemPermission.findUnique({
      where: { id },
      include: {
        rolePermissions: true,
      },
    });

    if (!permission) {
      throw new NotFoundException('权限不存在');
    }

    // 检查是否有角色使用该权限
    if (permission.rolePermissions.length > 0) {
      throw new BadRequestException('该权限正在被角色使用，无法删除');
    }

    return this.prisma.systemPermission.delete({
      where: { id },
    });
  }

  /**
   * 获取权限详情
   */
  async findOne(id: string) {
    const permission = await this.prisma.systemPermission.findUnique({
      where: { id },
      include: {
        menu: true,
      },
    });

    if (!permission) {
      throw new NotFoundException('权限不存在');
    }

    return permission;
  }

  /**
   * 获取权限列表（分页）
   */
  async findAll(query: QueryPermissionDto) {
    const { page = 1, limit = 50, keyword, type, menuId } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.SystemPermissionWhereInput = {};

    if (keyword) {
      where.OR = [
        { code: { contains: keyword } },
        { name: { contains: keyword } },
      ];
    }

    if (type) {
      where.type = { equals: type };
    }

    if (menuId !== undefined) {
      where.menuId = menuId ? { equals: menuId } : { equals: null };
    }

    const [data, total] = await Promise.all([
      this.prisma.systemPermission.findMany({
        where,
        skip,
        take: limit,
        include: {
          menu: {
            select: {
              id: true,
              name: true,
              title: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.systemPermission.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 根据菜单ID获取权限列表
   */
  async findByMenuId(menuId: string) {
    return this.prisma.systemPermission.findMany({
      where: { menuId },
      orderBy: { type: 'asc' },
    });
  }

  /**
   * 批量创建权限（用于初始化）
   */
  async batchCreate(permissions: CreatePermissionDto[]) {
    return this.prisma.$transaction(
      permissions.map((dto) =>
        this.prisma.systemPermission.create({ data: dto }),
      ),
    );
  }
}
