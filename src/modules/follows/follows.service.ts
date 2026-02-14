import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma';
import { QueryFollowDto } from './dto';

@Injectable()
export class FollowsService {
  constructor(private prisma: PrismaService) { }

  // 关注用户
  async follow(followerId: string, followingId: string) {
    if (followerId === followingId) {
      throw new BadRequestException('不能关注自己');
    }

    // 检查被关注用户是否存在
    const user = await this.prisma.user.findUnique({
      where: { id: followingId },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 检查是否已关注
    const existing = await this.prisma.userFollow.findUnique({
      where: {
        followerId_followingId: {
          followerId,
          followingId,
        },
      },
    });

    if (existing) {
      throw new ConflictException('已经关注过了');
    }

    return this.prisma.userFollow.create({
      data: {
        followerId,
        followingId,
      },
      select: {
        id: true,
        followerId: true,
        followingId: true,
        createdAt: true,
        following: {
          select: {
            id: true,
            name: true,
            avatar: true,
            bio: true,
          },
        },
      },
    });
  }

  // 取消关注
  async unfollow(followerId: string, followingId: string) {
    const existing = await this.prisma.userFollow.findUnique({
      where: {
        followerId_followingId: {
          followerId,
          followingId,
        },
      },
    });

    if (!existing) {
      throw new NotFoundException('未关注此用户');
    }

    await this.prisma.userFollow.delete({
      where: { id: existing.id },
    });

    return { message: '取消关注成功' };
  }

  // 获取关注列表（我关注的人）
  async getFollowing(userId: string, query: QueryFollowDto) {
    const { page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const [follows, total] = await Promise.all([
      this.prisma.userFollow.findMany({
        where: { followerId: userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          following: {
            select: {
              id: true,
              name: true,
              avatar: true,
              bio: true,
              position: true,
            },
          },
        },
      }),
      this.prisma.userFollow.count({ where: { followerId: userId } }),
    ]);

    return {
      data: follows.map((f) => f.following),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // 获取粉丝列表（关注我的人）
  async getFollowers(userId: string, query: QueryFollowDto) {
    const { page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const [follows, total] = await Promise.all([
      this.prisma.userFollow.findMany({
        where: { followingId: userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          follower: {
            select: {
              id: true,
              name: true,
              avatar: true,
              bio: true,
              position: true,
            },
          },
        },
      }),
      this.prisma.userFollow.count({ where: { followingId: userId } }),
    ]);

    // 检查当前用户是否关注了这些粉丝
    const followersWithMutual = await Promise.all(
      follows.map(async (f) => {
        const isMutual = await this.prisma.userFollow.findUnique({
          where: {
            followerId_followingId: {
              followerId: userId,
              followingId: f.follower.id,
            },
          },
        });
        return {
          ...f.follower,
          isMutual: !!isMutual,
        };
      }),
    );

    return {
      data: followersWithMutual,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // 检查是否已关注
  async isFollowing(followerId: string, followingId: string) {
    const existing = await this.prisma.userFollow.findUnique({
      where: {
        followerId_followingId: {
          followerId,
          followingId,
        },
      },
    });

    return { isFollowing: !!existing };
  }

  // 获取关注统计
  async getStats(userId: string) {
    const [followingCount, followersCount] = await Promise.all([
      this.prisma.userFollow.count({ where: { followerId: userId } }),
      this.prisma.userFollow.count({ where: { followingId: userId } }),
    ]);

    return {
      followingCount,
      followersCount,
    };
  }

  // 获取互相关注的用户
  async getMutualFollows(userId: string, query: QueryFollowDto) {
    const { page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    // 获取我关注的人
    const following = await this.prisma.userFollow.findMany({
      where: { followerId: userId },
      select: { followingId: true },
    });

    const followingIds = following.map((f) => f.followingId);

    // 在我关注的人中找出也关注我的
    const [mutuals, total] = await Promise.all([
      this.prisma.userFollow.findMany({
        where: {
          followerId: { in: followingIds },
          followingId: userId,
        },
        skip,
        take: limit,
        include: {
          follower: {
            select: {
              id: true,
              name: true,
              avatar: true,
              bio: true,
            },
          },
        },
      }),
      this.prisma.userFollow.count({
        where: {
          followerId: { in: followingIds },
          followingId: userId,
        },
      }),
    ]);

    return {
      data: mutuals.map((m) => m.follower),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
