import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma, PrismaService } from '../prisma';
import {
  CreateRoleDto,
  UpdateRoleDto,
  QueryRoleDto,
  AssignMenusDto,
  AssignPermissionsDto,
} from './dto';

@Injectable()
export class RoleService {
  constructor(private prisma: PrismaService) {}

  /**
   * 创建角色
   */
  async create(dto: CreateRoleDto) {
    // 检查角色代码是否重复
    const existingRoleByCode = await this.prisma.systemRole.findUnique({
      where: { code: dto.code },
    });

    if (existingRoleByCode) {
      throw new ConflictException('角色代码已存在');
    }

    // 检查角色名称是否重复
    const existingRoleByName = await this.prisma.systemRole.findFirst({
      where: { name: dto.name },
    });

    if (existingRoleByName) {
      throw new ConflictException('角色名称已存在');
    }

    return this.prisma.systemRole.create({
      data: dto,
    });
  }

  /**
   * 更新角色
   */
  async update(id: string, dto: UpdateRoleDto) {
    // 检查角色是否存在
    const role = await this.prisma.systemRole.findUnique({
      where: { id },
    });

    if (!role) {
      throw new NotFoundException('角色不存在');
    }

    // 检查角色代码是否重复（排除自己）
    if (dto.code) {
      const existingRoleByCode = await this.prisma.systemRole.findFirst({
        where: {
          code: dto.code,
          id: { not: id },
        },
      });

      if (existingRoleByCode) {
        throw new ConflictException('角色代码已存在');
      }
    }

    // 检查角色名称是否重复（排除自己）
    if (dto.name) {
      const existingRoleByName = await this.prisma.systemRole.findFirst({
        where: {
          name: dto.name,
          id: { not: id },
        },
      });

      if (existingRoleByName) {
        throw new ConflictException('角色名称已存在');
      }
    }

    return this.prisma.systemRole.update({
      where: { id },
      data: dto,
    });
  }

  /**
   * 删除角色
   */
  async delete(id: string) {
    // 检查角色是否存在
    const role = await this.prisma.systemRole.findUnique({
      where: { id },
    });

    if (!role) {
      throw new NotFoundException('角色不存在');
    }

    // 检查是否有管理员使用该角色
    const adminCount = await this.prisma.adminUser.count({
      where: { roleId: id },
    });

    if (adminCount > 0) {
      throw new BadRequestException('该角色正在被管理员使用，无法删除');
    }

    // 删除角色（级联删除角色菜单和角色权限关联）
    return this.prisma.systemRole.delete({
      where: { id },
    });
  }

  /**
   * 获取角色详情
   */
  async findOne(id: string) {
    const role = await this.prisma.systemRole.findUnique({
      where: { id },
      include: {
        roleMenus: {
          include: {
            menu: true,
          },
        },
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    if (!role) {
      throw new NotFoundException('角色不存在');
    }

    return role;
  }

  /**
   * 获取角色列表（分页）
   */
  async findAll(query: QueryRoleDto) {
    const { page = 1, limit = 20, keyword, isEnabled } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.SystemRoleWhereInput = {};

    if (keyword) {
      where.OR = [
        { code: { contains: keyword } },
        { name: { contains: keyword } },
      ];
    }

    if (isEnabled !== undefined) {
      where.isEnabled = { equals: isEnabled };
    }

    const [data, total] = await Promise.all([
      this.prisma.systemRole.findMany({
        where,
        skip,
        take: limit,
        include: {
          _count: {
            select: {
              roleMenus: true,
              rolePermissions: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.systemRole.count({ where }),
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
   * 为角色分配菜单
   */
  async assignMenus(roleId: string, dto: AssignMenusDto) {
    // 检查角色是否存在
    const role = await this.prisma.systemRole.findUnique({
      where: { id: roleId },
    });

    if (!role) {
      throw new NotFoundException('角色不存在');
    }

    // 检查所有菜单是否存在
    const menus = await this.prisma.systemMenu.findMany({
      where: { id: { in: dto.menuIds } },
    });

    if (menus.length !== dto.menuIds.length) {
      throw new BadRequestException('部分菜单不存在');
    }

    // 使用事务：先删除原有菜单，再添加新菜单
    return this.prisma.$transaction(async (tx) => {
      // 删除原有菜单
      await tx.roleMenu.deleteMany({
        where: { roleId },
      });

      // 添加新菜单
      if (dto.menuIds.length > 0) {
        await tx.roleMenu.createMany({
          data: dto.menuIds.map((menuId) => ({
            roleId,
            menuId,
          })),
        });
      }

      return { success: true };
    });
  }

  /**
   * 为角色分配权限
   */
  async assignPermissions(roleId: string, dto: AssignPermissionsDto) {
    // 检查角色是否存在
    const role = await this.prisma.systemRole.findUnique({
      where: { id: roleId },
    });

    if (!role) {
      throw new NotFoundException('角色不存在');
    }

    // 检查所有权限是否存在
    const permissions = await this.prisma.systemPermission.findMany({
      where: { id: { in: dto.permissionIds } },
    });

    if (permissions.length !== dto.permissionIds.length) {
      throw new BadRequestException('部分权限不存在');
    }

    // 使用事务：先删除原有权限，再添加新权限
    return this.prisma.$transaction(async (tx) => {
      // 删除原有权限
      await tx.rolePermission.deleteMany({
        where: { roleId },
      });

      // 添加新权限
      if (dto.permissionIds.length > 0) {
        await tx.rolePermission.createMany({
          data: dto.permissionIds.map((permissionId) => ({
            roleId,
            permissionId,
          })),
        });
      }

      return { success: true };
    });
  }

  /**
   * 获取角色的菜单列表
   */
  async getRoleMenus(roleId: string) {
    const role = await this.prisma.systemRole.findUnique({
      where: { id: roleId },
    });

    if (!role) {
      throw new NotFoundException('角色不存在');
    }

    const roleMenus = await this.prisma.roleMenu.findMany({
      where: { roleId },
      include: {
        menu: true,
      },
    });

    return roleMenus.map((rm) => rm.menu);
  }

  /**
   * 获取角色的权限列表
   */
  async getRolePermissions(roleId: string) {
    const role = await this.prisma.systemRole.findUnique({
      where: { id: roleId },
    });

    if (!role) {
      throw new NotFoundException('角色不存在');
    }

    const rolePermissions = await this.prisma.rolePermission.findMany({
      where: { roleId },
      include: {
        permission: true,
      },
    });

    return rolePermissions.map((rp) => rp.permission);
  }

  /**
   * 获取角色菜单树（含权限）
   */
  async getRoleMenuTree(roleId: string) {
    const role = await this.prisma.systemRole.findUnique({
      where: { id: roleId },
    });

    if (!role) {
      throw new NotFoundException('角色不存在');
    }

    const roleMenus = await this.prisma.roleMenu.findMany({
      where: { roleId },
      select: {
        id: true,
        roleId: true,
        menuId: true,
        createdAt: true,
        menu: {
          select: {
            id: true,
            parentId: true,
            name: true,
            title: true,
            path: true,
            icon: true,
            type: true,
            sortOrder: true,
            isVisible: true,
            isEnabled: true,
            component: true,
            remark: true,
            createdAt: true,
            updatedAt: true,
            permissions: {
              select: {
                id: true,
                menuId: true,
                code: true,
                name: true,
                type: true,
                remark: true,
                createdAt: true,
                updatedAt: true,
              },
            },
          },
        },
      },
    });

    const menus = roleMenus.map((rm) => rm.menu);

    // 获取角色的权限
    const rolePermissions = await this.getRolePermissions(roleId);
    const permissionIds = new Set(rolePermissions.map((p) => p.id));

    // 构建树形结构
    const buildTree = (parentId: string | null = null): any[] => {
      return menus
        .filter(
          (menu) =>
            menu.parentId === parentId && menu.isEnabled && menu.isVisible,
        )
        .map((menu) => ({
          ...menu,
          permissions: menu.permissions.filter((p) => permissionIds.has(p.id)),
          children: buildTree(menu.id),
        }))
        .sort((a, b) => a.sortOrder - b.sortOrder);
    };

    return buildTree();
  }

  /**
   * 迁移某个角色下的管理员账号到另一个角色
   * - 用于删除角色前的安全处理
   */
  async reassignAdmins(fromRoleId: string, targetRoleId: string) {
    if (fromRoleId === targetRoleId) {
      throw new BadRequestException('目标角色不能与当前角色相同');
    }

    const [fromRole, toRole] = await Promise.all([
      this.prisma.systemRole.findUnique({ where: { id: fromRoleId } }),
      this.prisma.systemRole.findUnique({ where: { id: targetRoleId } }),
    ]);

    if (!fromRole) {
      throw new NotFoundException('源角色不存在');
    }
    if (!toRole) {
      throw new NotFoundException('目标角色不存在');
    }

    // 将关联到 fromRoleId 的管理员迁移到 targetRoleId
    // 同时同步 admin_users.role（枚举）为目标角色 code（约定 code 与枚举一致）
    const updated = await this.prisma.adminUser.updateMany({
      where: { roleId: fromRoleId },
      data: {
        roleId: targetRoleId,
        role: toRole.code as any,
      },
    });

    return { success: true, updated: updated.count };
  }
}
