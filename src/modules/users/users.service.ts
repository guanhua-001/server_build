import {
  Injectable,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma';
import { CreateUserDto, UpdateUserDto } from './dto';
import * as bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { UserType } from '../prisma';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(createUserDto: CreateUserDto) {
    const { email, phone, password, ...rest } = createUserDto;

    // 重要：空字符串会触发 unique 冲突（多个用户 phone=''），统一按“未填写”处理
    const normalizedPhone = typeof phone === 'string' && phone.trim() ? phone.trim() : undefined;

    // 检查邮箱是否已存在
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existingUser) {
      throw new ConflictException('该邮箱已被注册');
    }

    // 检查手机号是否已存在
    if (normalizedPhone) {
      const existingPhone = await this.prisma.user.findUnique({
        where: { phone: normalizedPhone },
      });
      if (existingPhone) {
        throw new ConflictException('该手机号已被注册');
      }
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10);

    // 创建用户（新注册用户默认状态为 BANNED，需要管理员审核通过）
    try {
      const user = await this.prisma.user.create({
        data: {
          email,
          phone: normalizedPhone,
          password: hashedPassword,
          status: 'BANNED', // 新注册用户默认状态为 BANNED，需要管理员审核通过
          ...rest,
        },
        select: {
          id: true,
          email: true,
          phone: true,
          name: true,
          avatar: true,
          bio: true,
          userType: true,
          createdAt: true,
        },
      });

      if (user.userType === UserType.MEDICAL_INSTITUTION) {
        // 新注册的医疗机构名称为空，需要用户后续填写
        const name = '';

        try {
          await (this.prisma.institution as any).create({
            data: {
              userId: user.id,
              name,
              region: '',
              logo: user.avatar || undefined,
              updateDate: new Date(),
            },
          });
        } catch (e: unknown) {
          // 如果遇到唯一性冲突，记录错误但不阻止用户注册
          // 机构名称允许为空，用户可以在后续填写机构信息时设置名称
          if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
            console.error('创建机构时遇到唯一性冲突，机构名称将保持为空，用户可在后续填写:', e);
            // 不抛出错误，允许用户注册成功，机构信息可以在后续填写
          } else {
            // 其他错误仍然抛出
            throw e;
          }
        }
      }

      // 创建用户审核记录（默认待审核）
      try {
        await this.prisma.userAudit.create({
          data: {
            userId: user.id,
            status: 'PENDING', // 默认待审核，需要管理员审核通过
            reason: '新用户注册，待管理员审核',
          },
        });
      } catch (e) {
        // 如果创建审核记录失败，记录日志但不影响用户注册
        console.error('创建用户审核记录失败:', e);
      }

      return user;
    } catch (err: unknown) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const target = (err.meta as { target?: string[] | string } | undefined)?.target;
        const t = Array.isArray(target) ? target.join(',') : target ?? '';
        if (String(t).includes('phone')) throw new ConflictException('该手机号已被注册');
        if (String(t).includes('email')) throw new ConflictException('该邮箱已被注册');
        throw new ConflictException('注册信息已存在，请检查后重试');
      }
      throw err;
    }
  }

  async findAll(page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          phone: true,
          name: true,
          avatar: true,
          bio: true,
          position: true,
          userType: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count(),
    ]);

    return {
      data: users,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        phone: true,
        name: true,
        avatar: true,
        bio: true,
        position: true,
        userType: true,
        idCardFront: true,
        idCardBack: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // 分别查询各个关联的计数
    const [
      postsCount,
      questionsCount,
      answersCount,
      followersCount,
      followingCount,
    ] = await Promise.all([
      this.prisma.post.count({ where: { authorId: id } }),
      this.prisma.question.count({ where: { authorId: id } }),
      this.prisma.answer.count({ where: { authorId: id } }),
      this.prisma.userFollow.count({ where: { followingId: id } }),
      this.prisma.userFollow.count({ where: { followerId: id } }),
    ]);

    return {
      ...user,
      _count: {
        posts: postsCount,
        questions: questionsCount,
        answers: answersCount,
        followers: followersCount,
        following: followingCount,
      },
    };

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    return user;
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 如果更新邮箱，检查新邮箱是否已被其他用户使用
    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const existingUser = await this.prisma.user.findUnique({
        where: { email: updateUserDto.email },
      });
      if (existingUser && existingUser.id !== id) {
        throw new ConflictException('该邮箱已被其他用户使用');
      }
    }

    // 如果更新手机号，检查新手机号是否已被其他用户使用
    if (updateUserDto.phone && updateUserDto.phone !== user.phone) {
      const normalizedPhone = updateUserDto.phone.trim() || undefined;
      if (normalizedPhone) {
        const existingUser = await this.prisma.user.findUnique({
          where: { phone: normalizedPhone },
        });
        if (existingUser && existingUser.id !== id) {
          throw new ConflictException('该手机号已被其他用户使用');
        }
      }
    }

    // 规范化手机号：空字符串转为 undefined
    const normalizedData = {
      ...updateUserDto,
      phone: updateUserDto.phone && updateUserDto.phone.trim() 
        ? updateUserDto.phone.trim() 
        : updateUserDto.phone === '' 
          ? undefined 
          : updateUserDto.phone,
    };

    return this.prisma.user.update({
      where: { id },
      data: normalizedData,
      select: {
        id: true,
        email: true,
        phone: true,
        name: true,
        avatar: true,
        bio: true,
        position: true,
        userType: true,
        idCardFront: true,
        idCardBack: true,
        updatedAt: true,
      },
    });
  }

  async remove(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    await this.prisma.user.delete({
      where: { id },
    });

    return { message: '用户删除成功' };
  }

  // 获取用户统计信息
  async getUserStats(userId: string, currentUserId?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        lastLoginAt: true,
      },
    });

    if (!user) {
      // 如果查询的是当前登录用户自己的统计信息，说明用户账号已被删除
      if (currentUserId && userId === currentUserId) {
        throw new UnauthorizedException('用户账号不存在或已被删除');
      }
      // 如果查询的是其他用户，返回 404
      throw new NotFoundException('用户不存在');
    }

    // 分别查询各个关联的计数
    const [
      postsCount,
      newsCount,
      questionsCount,
      answersCount,
      favoritesCount,
      followersCount,
      followingCount,
    ] = await Promise.all([
      this.prisma.post.count({ where: { authorId: userId } }),
      this.prisma.news.count({ where: { authorId: userId } }),
      this.prisma.question.count({ where: { authorId: userId } }),
      this.prisma.answer.count({ where: { authorId: userId } }),
      this.prisma.favorite.count({ where: { userId } }),
      this.prisma.userFollow.count({ where: { followingId: userId } }),
      this.prisma.userFollow.count({ where: { followerId: userId } }),
    ]);

    return {
      lastLoginAt: user.lastLoginAt,
      _count: {
        posts: postsCount,
        news: newsCount,
        questions: questionsCount,
        answers: answersCount,
        favorites: favoritesCount,
        followers: followersCount,
        following: followingCount,
      },
    };
  }
}
