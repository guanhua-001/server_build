import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, PrismaService } from '../prisma';
import { CreateNewsDto, QueryNewsDto } from './dto';
import { validateIdCardForSingleUser } from '../users/utils/idcard-validator';

@Injectable()
export class NewsService {
  constructor(private prisma: PrismaService) {}

  async create(authorId: string, createNewsDto: CreateNewsDto) {
    // 验证个人用户身份证
    await validateIdCardForSingleUser(this.prisma, authorId);
    
    // 前台用户发布的行业资讯默认不激活，需要管理员审核
    const isPublished = false;
    
    // 创建 News 记录
    return this.prisma.news.create({
      data: {
        ...createNewsDto,
        authorId,
        isPublished,
        publishedAt: undefined, // 待审核通过后再设置发布时间
      },
    });
  }

  /**
   * 管理员创建行业资讯
   * 跳过身份证验证，默认发布，使用 adminAuthorId 关联管理员账号
   */
  async createByAdmin(adminId: string, createNewsDto: CreateNewsDto) {
    // 验证管理员是否存在
    const admin = await this.prisma.adminUser.findUnique({
      where: { id: adminId },
      select: { id: true },
    });

    if (!admin) {
      throw new NotFoundException('管理员账号不存在');
    }

    // 管理员创建的行业资讯默认发布
    const isPublished = true;
    
    // 创建 News 记录，使用 adminAuthorId 关联管理员
    return this.prisma.news.create({
      data: {
        ...createNewsDto,
        adminAuthorId: adminId, // 关联管理员账号
        authorId: null, // 普通用户作者ID为空
        isPublished,
        publishedAt: new Date(), // 管理员创建时立即发布
      },
    });
  }

  async findAll(query: QueryNewsDto) {
    const { page = 1, limit = 10, category, keyword } = query;

    const skip = (page - 1) * limit;

    const where: Prisma.NewsWhereInput = {
      isPublished: true,
    };

    if (category) {
      where.category = category;
    }

    if (keyword) {
      where.OR = [
        { title: { contains: keyword } },
        { summary: { contains: keyword } },
      ];
    }

    const [news, total] = await Promise.all([
      this.prisma.news.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ isFeatured: 'desc' }, { publishedAt: 'desc' }],
        select: {
          id: true,
          title: true,
          summary: true,
          category: true,
          image: true,
          isFeatured: true,
          viewCount: true,
          publishedAt: true,
        },
      }),
      this.prisma.news.count({ where }),
    ]);

    return {
      data: news,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const news = await this.prisma.news.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            avatar: true,
            email: true,
            phone: true,
            userType: true,
            companyInfo: {
              select: {
                companyName: true,
                contactPhone: true,
                contactEmail: true,
              },
            },
            croInfo: {
              select: {
                organizationName: true,
                contactPhone: true,
                contactEmail: true,
              },
            },
            smoInfo: {
              select: {
                organizationName: true,
                contactPhone: true,
                contactEmail: true,
              },
            },
            institutionProfile: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    if (!news) {
      throw new NotFoundException('行业资讯不存在');
    }

    // 增加浏览量
    await this.prisma.news.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });

    return news;
  }

  async update(id: string, updateNewsDto: Partial<CreateNewsDto>) {
    const news = await this.prisma.news.findUnique({
      where: { id },
    });

    if (!news) {
      throw new NotFoundException('行业资讯不存在');
    }

    return this.prisma.news.update({
      where: { id },
      data: updateNewsDto,
    });
  }

  async remove(id: string) {
    const news = await this.prisma.news.findUnique({
      where: { id },
    });

    if (!news) {
      throw new NotFoundException('行业资讯不存在');
    }

    await this.prisma.news.delete({
      where: { id },
    });

    return { message: '行业资讯删除成功' };
  }

  // 用户删除自己的行业资讯
  async removeMyNews(id: string, authorId: string) {
    const news = await this.prisma.news.findUnique({
      where: { id },
    });

    if (!news) {
      throw new NotFoundException('行业资讯不存在');
    }

    if (news.authorId !== authorId) {
      throw new NotFoundException('无权删除此行业资讯');
    }

    await this.prisma.news.delete({
      where: { id },
    });

    return { message: '行业资讯删除成功' };
  }

  // 获取焦点行业资讯
  async getFeaturedNews() {
    return this.prisma.news.findFirst({
      where: {
        isPublished: true,
        isFeatured: true,
      },
      orderBy: { publishedAt: 'desc' },
    });
  }

  // 获取行业资讯分类列表
  getCategories() {
    return [
      { value: 'POLICY', label: '政策法规' },
      { value: 'REPORT', label: '行业报告' },
      { value: 'INNOVATION', label: '技术创新' },
      { value: 'GUIDE', label: '指南解读' },
      { value: 'STATISTICS', label: '数据统计' },
      { value: 'EXPERIENCE', label: '经验分享' },
    ];
  }

  // 获取用户的行业资讯列表（只返回已发布的文章）
  async getMyNews(authorId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const where: Prisma.NewsWhereInput = {
      authorId,
      isPublished: true, // 只返回已发布的文章
    };

    const [news, total] = await Promise.all([
      this.prisma.news.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          summary: true,
          category: true,
          image: true,
          isPublished: true,
          viewCount: true,
          createdAt: true,
          publishedAt: true,
        },
      }),
      this.prisma.news.count({ where }),
    ]);

    return {
      data: news,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
