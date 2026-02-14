import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, PrismaService } from '../prisma';
import { CreatePostDto, CreateCommentDto, QueryPostDto } from './dto';
import { validateIdCardForSingleUser } from '../users/utils/idcard-validator';

@Injectable()
export class PostsService {
  constructor(private prisma: PrismaService) {}

  async create(createPostDto: CreatePostDto) {
    // 验证个人用户身份证
    await validateIdCardForSingleUser(this.prisma, createPostDto.authorId);
    
    const { tags, category, ...rest } = createPostDto;
    const tagsString = Array.isArray(tags) ? tags.join(',') : tags;
    
    // 前台用户发布的帖子默认不激活，需要管理员审核
    const isPublished = false;
    
    // 如果分类为 QA（问答求助），需要同时创建 Question 记录
    if (category === 'QA') {
      return this.prisma.$transaction(async (tx) => {
        // 创建 Post 记录
        const post = await tx.post.create({
          data: {
            ...rest,
            category,
            tags: tagsString,
            isPublished,
          },
          include: {
            author: {
              select: {
                id: true,
                name: true,
                avatar: true,
              },
            },
          },
        });

        // 同时创建 Question 记录，绑定到用户
        const question = await tx.question.create({
          data: {
            authorId: createPostDto.authorId,
            title: createPostDto.title,
            content: createPostDto.content,
            tags: tagsString,
          },
        });

        // 返回 Post，并在返回数据中添加 questionId
        return {
          ...post,
          questionId: question.id,
        };
      });
    }

    // 非 QA 分类，只创建 Post 记录
    const data = {
      ...rest,
      category,
      tags: tagsString,
      isPublished,
    };
    return this.prisma.post.create({
      data,
      include: {
        author: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
      },
    });
  }

  async findAll(query: QueryPostDto) {
    const {
      page = 1,
      limit = 10,
      category,
      authorId,
      keyword,
      tag,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * limit;

    const where: Prisma.PostWhereInput = {
      isPublished: true,
    };

    if (category) {
      where.category = category;
    }

    if (authorId) {
      where.authorId = authorId;
    }

    if (keyword) {
      where.OR = [
        { title: { contains: keyword } },
        { content: { contains: keyword } },
      ];
    }

    // 按话题标签筛选
    if (tag) {
      where.tags = { contains: tag };
    }

    const orderBy: Prisma.PostOrderByWithRelationInput = {};
    if (sortBy === 'likeCount') {
      orderBy.likeCount = sortOrder;
    } else if (sortBy === 'viewCount') {
      orderBy.viewCount = sortOrder;
    } else {
      orderBy.createdAt = sortOrder;
    }

    // 置顶帖子优先
    const [posts, total] = await Promise.all([
      this.prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ isTop: 'desc' }, orderBy],
        include: {
          author: {
            select: {
              id: true,
              name: true,
              avatar: true,
            },
          },
          _count: {
            select: {
              comments: true,
            },
          },
        },
      }),
      this.prisma.post.count({ where }),
    ]);

    // 对于 QA 类型的 Post，查找对应的 Question ID
    const postsWithQuestionId = await Promise.all(
      posts.map(async (p) => {
        let questionId: string | undefined;
        if (p.category === 'QA') {
          // 根据 authorId、title、createdAt 查找对应的 Question
          const question = await this.prisma.question.findFirst({
            where: {
              authorId: p.authorId,
              title: p.title,
              createdAt: {
                gte: new Date(p.createdAt.getTime() - 1000), 
                lte: new Date(p.createdAt.getTime() + 1000),
              },
            },
            select: { id: true },
            orderBy: { createdAt: 'desc' },
          });
          questionId = question?.id;
        }
        return {
          ...p,
          tags: p.tags ? p.tags.split(',') : [],
          questionId,
        };
      })
    );

    return {
      data: postsWithQuestionId,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const post = await this.prisma.post.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            avatar: true,
            bio: true,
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
        comments: {
          where: { parentId: null },
          include: {
            author: {
              select: {
                id: true,
                name: true,
                avatar: true,
              },
            },
            replies: {
              include: {
                author: {
                  select: {
                    id: true,
                    name: true,
                    avatar: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!post) {
      throw new NotFoundException('帖子不存在');
    }

    // 增加浏览量
    await this.prisma.post.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });

    return {
      ...post,
      tags: post.tags ? post.tags.split(',') : [],
    };
  }

  async update(id: string, updatePostDto: Partial<CreatePostDto>) {
    const post = await this.prisma.post.findUnique({
      where: { id },
    });

    if (!post) {
      throw new NotFoundException('帖子不存在');
    }

    const { tags, ...rest } = updatePostDto;
    const data = {
      ...rest,
      tags: Array.isArray(tags) ? tags.join(',') : tags,
    };

    return this.prisma.post.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    const post = await this.prisma.post.findUnique({
      where: { id },
    });

    if (!post) {
      throw new NotFoundException('帖子不存在');
    }

    await this.prisma.post.delete({
      where: { id },
    });

    return { message: '帖子删除成功' };
  }

  // 点赞帖子
  async likePost(id: string, userId: string) {
    // 验证个人用户身份证
    await validateIdCardForSingleUser(this.prisma, userId);
    
    const post = await this.prisma.post.findUnique({
      where: { id },
    });

    if (!post) {
      throw new NotFoundException('帖子不存在');
    }

    return this.prisma.post.update({
      where: { id },
      data: { likeCount: { increment: 1 } },
    });
  }

  // 点赞评论
  async likeComment(userId: string, id: string) {
    // 验证个人用户身份证
    await validateIdCardForSingleUser(this.prisma, userId);
    
    const comment = await this.prisma.comment.findUnique({
      where: { id },
    });

    if (!comment) {
      throw new NotFoundException('评论不存在');
    }

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.commentLike.findUnique({
        where: {
          userId_commentId: { userId, commentId: id },
        },
        select: { id: true },
      });

      if (existing) {
        await tx.commentLike.delete({ where: { id: existing.id } });
        const updated = await tx.comment.update({
          where: { id },
          data: { likeCount: { decrement: 1 } },
          select: { likeCount: true },
        });
        if (updated.likeCount < 0) {
          const fixed = await tx.comment.update({
            where: { id },
            data: { likeCount: 0 },
            select: { likeCount: true },
          });
          return { liked: false, likeCount: fixed.likeCount };
        }
        return { liked: false, likeCount: updated.likeCount };
      }

      await tx.commentLike.create({
        data: { userId, commentId: id },
        select: { id: true },
      });
      const updated = await tx.comment.update({
        where: { id },
        data: { likeCount: { increment: 1 } },
        select: { likeCount: true },
      });
      return { liked: true, likeCount: updated.likeCount };
    });
  }

  // 获取最新帖子
  async getLatestPosts(limit = 3) {
    const where = { isPublished: true };
    
    const [posts, total] = await Promise.all([
      this.prisma.post.findMany({
        where,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              avatar: true,
            },
          },
          _count: {
            select: {
              comments: true,
            },
          },
        },
      }),
      this.prisma.post.count({ where }),
    ]);

    return {
      data: posts,
      meta: {
        total,
        page: 1,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // 添加评论
  async addComment(postId: string, createCommentDto: CreateCommentDto) {
    // 验证个人用户身份证
    await validateIdCardForSingleUser(this.prisma, createCommentDto.authorId);
    
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new NotFoundException('帖子不存在');
    }

    return this.prisma.comment.create({
      data: {
        postId,
        ...createCommentDto,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
      },
    });
  }

  // 获取热门话题
  async getHotTopics(limit = 5) {
    const where = { isActive: true };
    
    const [topics, total] = await Promise.all([
      this.prisma.hotTopic.findMany({
        where,
        take: limit,
        orderBy: { count: 'desc' },
        select: {
          id: true,
          name: true,
          count: true,
        },
      }),
      this.prisma.hotTopic.count({ where }),
    ]);

    return {
      data: topics,
      meta: {
        total,
        page: 1,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // 获取社区统计数据
  async getCommunityStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalPosts, totalUsers, todayPosts, todayComments] =
      await Promise.all([
        this.prisma.post.count({ where: { isPublished: true } }),
        this.prisma.user.count({ where: { status: 'ACTIVE' } }),
        this.prisma.post.count({
          where: {
            isPublished: true,
            createdAt: { gte: today },
          },
        }),
        this.prisma.comment.count({
          where: {
            createdAt: { gte: today },
          },
        }),
      ]);

    return {
      totalPosts,
      totalUsers,
      todayPosts,
      todayComments,
    };
  }

  // 获取用户的帖子列表
  async getMyPosts(authorId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [posts, total] = await Promise.all([
      this.prisma.post.findMany({
        where: { authorId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              comments: true,
            },
          },
        },
      }),
      this.prisma.post.count({ where: { authorId } }),
    ]);

    return {
      data: posts,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // 获取分类列表
  getCategories() {
    return [
      { value: 'TECH_DISCUSSION', label: '技术讨论' },
      { value: 'EXPERIENCE', label: '经验分享' },
      { value: 'RESOURCE', label: '资源分享' },
      { value: 'QA', label: '问答求助' },
      { value: 'INDUSTRY', label: '行业动态' },
    ];
  }

  // 更新热门话题统计
  async updateHotTopicsCount() {
    // 获取所有活跃的热门话题
    const hotTopics = await this.prisma.hotTopic.findMany({
      where: { isActive: true },
    });

    // 对每个话题统计包含该标签的帖子数量
    for (const topic of hotTopics) {
      const count = await this.prisma.post.count({
        where: {
          isPublished: true,
          tags: { contains: topic.name },
        },
      });

      // 更新话题的讨论数量
      await this.prisma.hotTopic.update({
        where: { id: topic.id },
        data: { count },
      });
    }

    return { message: '热门话题统计已更新' };
  }

  // 根据帖子标签自动创建/更新热门话题
  async syncHotTopicsFromPosts() {
    // 获取所有帖子的标签
    const posts = await this.prisma.post.findMany({
      where: { isPublished: true },
      select: { tags: true },
    });

    // 统计每个标签的使用次数
    const tagCounts: Record<string, number> = {};
    for (const post of posts) {
      if (post.tags) {
        for (const tag of post.tags) {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        }
      }
    }

    // 更新或创建热门话题
    for (const [tagName, count] of Object.entries(tagCounts)) {
      const existing = await this.prisma.hotTopic.findUnique({
        where: { name: tagName },
      });

      if (existing) {
        await this.prisma.hotTopic.update({
          where: { name: tagName },
          data: { count },
        });
      } else {
        // 如果标签使用次数大于等于3，自动创建为热门话题
        if (count >= 3) {
          await this.prisma.hotTopic.create({
            data: {
              name: tagName,
              count,
              isActive: true,
            },
          });
        }
      }
    }

    return { message: '热门话题同步完成' };
  }

  // 获取可用的话题标签列表（用于发帖时选择）
  async getAvailableTags() {
    // 获取热门话题作为推荐标签
    const hotTopics = await this.prisma.hotTopic.findMany({
      where: { isActive: true },
      orderBy: { count: 'desc' },
      take: 20,
      select: { name: true, count: true },
    });

    return hotTopics.map((t) => ({
      label: t.name,
      value: t.name,
      count: t.count,
    }));
  }
}
