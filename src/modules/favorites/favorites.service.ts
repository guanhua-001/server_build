import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PrismaService } from '../prisma';
import { CreateFavoriteDto, QueryFavoriteDto, FavoriteTargetType } from './dto';

@Injectable()
export class FavoritesService {
  constructor(private prisma: PrismaService) {}

  // 添加收藏
  async create(userId: string, createFavoriteDto: CreateFavoriteDto) {
    const { targetId, targetType } = createFavoriteDto;

    // 检查是否已收藏
    const existing = await this.prisma.favorite.findFirst({
      where: {
        userId,
        targetId,
        targetType: targetType as any,
      },
    });

    if (existing) {
      throw new ConflictException('已经收藏过了');
    }

    let target: { id: string } | null = null;
    switch (targetType) {
      case FavoriteTargetType.INSTITUTION:
        target = await this.prisma.institution.findUnique({
          where: { id: targetId },
          select: { id: true },
        });
        break;
      case FavoriteTargetType.POST:
        target = await this.prisma.post.findUnique({
          where: { id: targetId },
          select: { id: true },
        });
        break;
      case FavoriteTargetType.QUESTION:
        target = await this.prisma.question.findUnique({
          where: { id: targetId },
          select: { id: true },
        });
        break;
      case FavoriteTargetType.NEWS:
        target = await this.prisma.news.findUnique({
          where: { id: targetId },
          select: { id: true },
        });
        break;
      case FavoriteTargetType.PROJECT:
        target = await this.prisma.project.findUnique({
          where: { id: targetId },
          select: { id: true },
        });
        break;
    }

    if (!target) {
      throw new BadRequestException('关联数据不存在或无效');
    }

    return this.prisma.favorite.create({
      data: {
        userId,
        targetId,
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        targetType: targetType as any,
      },
    });
  }

  // 获取用户收藏列表
  async findAll(userId: string, query: QueryFavoriteDto) {
    const { targetType, page = 1, limit = 10 } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.FavoriteWhereInput = { userId: { equals: userId } };
    if (targetType) {
      where.targetType = { equals: targetType as any };
    }

    const [favorites, total] = await Promise.all([
      this.prisma.favorite.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.favorite.count({ where }),
    ]);

    // 根据类型获取详细信息
    const enrichedFavorites = await Promise.all(
      favorites.map(async (favorite) => {
        let detail: Record<string, unknown> | null = null;
        switch (favorite.targetType) {
          case 'INSTITUTION':
            detail = await this.prisma.institution.findUnique({
              where: { id: favorite.targetId },
              select: {
                id: true,
                name: true,
                englishName: true,
                icon: true,
                level: true,
                region: true,
              },
            });
            break;
          case 'POST':
            detail = await this.prisma.post.findUnique({
              where: { id: favorite.targetId },
              select: {
                id: true,
                title: true,
                category: true,
                createdAt: true,
              },
            });
            break;
          case 'QUESTION':
            detail = await this.prisma.question.findUnique({
              where: { id: favorite.targetId },
              select: { id: true, title: true, tags: true, createdAt: true },
            });
            break;
          case 'NEWS':
            detail = await this.prisma.news.findUnique({
              where: { id: favorite.targetId },
              select: {
                id: true,
                title: true,
                category: true,
                publishedAt: true,
              },
            });
            break;
          case 'PROJECT':
            detail = await this.prisma.project.findUnique({
              where: { id: favorite.targetId },
              select: {
                id: true,
                title: true,
                progress: true,
                trialCategory: true,
                createdAt: true,
              },
            });
            break;
        }
        return { ...favorite, detail };
      }),
    );

    return {
      data: enrichedFavorites,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // 取消收藏
  async remove(
    userId: string,
    targetId: string,
    targetType: FavoriteTargetType,
  ) {
    const favorite = await this.prisma.favorite.findFirst({
      where: {
        userId,
        targetId,
        targetType: targetType as any,
      },
    });

    if (!favorite) {
      throw new NotFoundException('收藏不存在');
    }

    await this.prisma.favorite.delete({
      where: { id: favorite.id },
    });

    return { message: '取消收藏成功' };
  }

  // 检查是否已收藏
  async isFavorited(
    userId: string,
    targetId: string,
    targetType: FavoriteTargetType,
  ) {
    const favorite = await this.prisma.favorite.findFirst({
      where: {
        userId,
        targetId,
        targetType: targetType as any,
      },
    });

    return { isFavorited: !!favorite };
  }

  // 获取收藏统计
  async getStats(userId: string) {
    const [institutions, posts, questions, news, projects] = await Promise.all([
      this.prisma.favorite.count({
        where: { userId, targetType: 'INSTITUTION' },
      }),
      this.prisma.favorite.count({ where: { userId, targetType: 'POST' } }),
      this.prisma.favorite.count({ where: { userId, targetType: 'QUESTION' } }),
      this.prisma.favorite.count({ where: { userId, targetType: 'NEWS' } }),
      this.prisma.favorite.count({ where: { userId, targetType: 'PROJECT' } }),
    ]);

    return {
      institutions,
      posts,
      questions,
      news,
      projects,
      total: institutions + posts + questions + news + projects,
    };
  }
}
