import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { Prisma, PrismaService, MenuType } from '../prisma';
import { CreateMenuDto, UpdateMenuDto, QueryMenuDto } from './dto';

@Injectable()
export class MenuService {
  constructor(private prisma: PrismaService) {}

  /**
   * 创建菜单
   */
  async create(dto: CreateMenuDto) {
    // 如果有父菜单，检查父菜单是否存在
    if (dto.parentId) {
      const parentMenu = await this.prisma.systemMenu.findUnique({
        where: { id: dto.parentId },
      });
      if (!parentMenu) {
        throw new NotFoundException('父菜单不存在');
      }
    }

    // 检查菜单名称是否重复
    const existingMenu = await this.prisma.systemMenu.findFirst({
      where: {
        name: dto.name,
        parentId: dto.parentId || null,
      },
    });

    if (existingMenu) {
      throw new ConflictException('同级菜单名称已存在');
    }

    return this.prisma.systemMenu.create({
      data: dto,
    });
  }

  /**
   * 更新菜单
   */
  async update(id: string, dto: UpdateMenuDto) {
    // 检查菜单是否存在
    const menu = await this.prisma.systemMenu.findUnique({
      where: { id },
    });

    if (!menu) {
      throw new NotFoundException('菜单不存在');
    }

    // 如果修改父菜单，检查父菜单是否存在
    if (dto.parentId) {
      // 不能将菜单的父菜单设置为自己
      if (dto.parentId === id) {
        throw new BadRequestException('不能将菜单的父菜单设置为自己');
      }

      const parentMenu = await this.prisma.systemMenu.findUnique({
        where: { id: dto.parentId },
      });
      if (!parentMenu) {
        throw new NotFoundException('父菜单不存在');
      }
    }

    // 检查菜单名称是否重复（排除自己）
    if (dto.name) {
      const existingMenu = await this.prisma.systemMenu.findFirst({
        where: {
          name: dto.name,
          parentId: dto.parentId !== undefined ? dto.parentId : menu.parentId,
          id: { not: id },
        },
      });

      if (existingMenu) {
        throw new ConflictException('同级菜单名称已存在');
      }
    }

    return this.prisma.systemMenu.update({
      where: { id },
      data: dto,
    });
  }

  /**
   * 删除菜单
   */
  async delete(id: string) {
    // 检查菜单是否存在
    const menu = await this.prisma.systemMenu.findUnique({
      where: { id },
      include: {
        children: true,
        permissions: true,
      },
    });

    if (!menu) {
      throw new NotFoundException('菜单不存在');
    }

    // 检查是否有子菜单
    if (menu.children.length > 0) {
      throw new BadRequestException('存在子菜单，无法删除');
    }

    // 检查是否有关联权限
    if (menu.permissions.length > 0) {
      throw new BadRequestException('存在关联权限，请先删除相关权限');
    }

    return this.prisma.systemMenu.delete({
      where: { id },
    });
  }

  /**
   * 获取菜单详情
   */
  async findOne(id: string) {
    const menu = await this.prisma.systemMenu.findUnique({
      where: { id },
      include: {
        parent: true,
        children: {
          orderBy: { sortOrder: 'asc' },
        },
        permissions: true,
      },
    });

    if (!menu) {
      throw new NotFoundException('菜单不存在');
    }

    return menu;
  }

  /**
   * 获取菜单列表（分页）
   */
  async findAll(query: QueryMenuDto) {
    const {
      page = 1,
      limit = 50,
      keyword,
      type,
      parentId,
      isVisible,
      isEnabled,
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.SystemMenuWhereInput = {};

    if (keyword) {
      where.OR = [
        { name: { contains: keyword } },
        { title: { contains: keyword } },
      ];
    }

    if (type) {
      where.type = { equals: type };
    }

    if (parentId !== undefined) {
      where.parentId = parentId ? { equals: parentId } : { equals: null };
    }

    if (isVisible !== undefined) {
      where.isVisible = { equals: isVisible };
    }

    if (isEnabled !== undefined) {
      where.isEnabled = { equals: isEnabled };
    }

    const [data, total] = await Promise.all([
      this.prisma.systemMenu.findMany({
        where,
        skip,
        take: limit,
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
          parent: {
            select: {
              id: true,
              name: true,
              title: true,
            },
          },
        },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      }),
      this.prisma.systemMenu.count({ where }),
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
   * 获取菜单树
   */
  async getMenuTree() {
    const allMenus = await this.prisma.systemMenu.findMany({
      where: { isEnabled: true },
      include: {
        permissions: true,
      },
      orderBy: { sortOrder: 'asc' },
    });

    // 构建树形结构
    const buildTree = (parentId: string | null = null): any[] => {
      return allMenus
        .filter((menu) => menu.parentId === parentId)
        .map((menu) => ({
          ...menu,
          children: buildTree(menu.id),
        }));
    };

    return buildTree();
  }

  /**
   * 获取角色菜单树（用于前端显示）
   */
  async getRoleMenuTree(roleId: string) {
    // 获取角色的所有菜单
    const roleMenus = await this.prisma.roleMenu.findMany({
      where: { roleId },
      include: {
        menu: {
          include: {
            permissions: true,
          },
        },
      },
    });

    const menuIds = new Set(roleMenus.map((rm) => rm.menu.id));
    const menus = roleMenus.map((rm) => rm.menu);

    // 构建树形结构
    const buildTree = (parentId: string | null = null): any[] => {
      return menus
        .filter(
          (menu) =>
            menu.parentId === parentId && menu.isEnabled && menu.isVisible,
        )
        .map((menu) => ({
          ...menu,
          children: buildTree(menu.id),
        }))
        .sort((a, b) => a.sortOrder - b.sortOrder);
    };

    return buildTree();
  }
}
