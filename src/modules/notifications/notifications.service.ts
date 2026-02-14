import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, PrismaService } from '../prisma';
import {
  CreateNotificationDto,
  QueryNotificationDto,
  NotificationType,
} from './dto';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  // 创建通知
  async create(createNotificationDto: CreateNotificationDto) {
    return this.prisma.notification.create({
      data: {
        ...createNotificationDto,
        type: createNotificationDto.type as any,
      },
    });
  }

  // 批量创建通知
  async createMany(notifications: CreateNotificationDto[]) {
    return this.prisma.notification.createMany({
      data: notifications.map((n) => ({
        ...n,
        type: n.type as any,
      })),
    });
  }

  // 获取用户通知列表
  async findAll(userId: string, query: QueryNotificationDto) {
    const { page = 1, limit = 20, type, isRead } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.NotificationWhereInput = { userId: { equals: userId } };
    if (type) {
      where.type = { equals: type as any };
    }
    if (isRead !== undefined) {
      where.isRead = { equals: isRead };
    }

    const [notifications, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where }),
    ]);

    return {
      data: notifications,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // 标记单条通知为已读
  async markAsRead(userId: string, notificationId: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification || notification.userId !== userId) {
      throw new NotFoundException('通知不存在');
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });
  }

  // 标记所有通知为已读
  async markAllAsRead(userId: string, type?: NotificationType) {
    const where: Prisma.NotificationWhereInput = {
      userId: { equals: userId },
      isRead: { equals: false },
    };
    if (type) {
      where.type = { equals: type as any };
    }

    await this.prisma.notification.updateMany({
      where,
      data: { isRead: true },
    });

    return { message: '已全部标记为已读' };
  }

  // 获取未读通知数
  async getUnreadCount(userId: string) {
    const [total, system, comment, like, follow, answer, mention] =
      await Promise.all([
        this.prisma.notification.count({ where: { userId, isRead: false } }),
        this.prisma.notification.count({
          where: { userId, isRead: false, type: 'SYSTEM' },
        }),
        this.prisma.notification.count({
          where: { userId, isRead: false, type: 'COMMENT' },
        }),
        this.prisma.notification.count({
          where: { userId, isRead: false, type: 'LIKE' },
        }),
        this.prisma.notification.count({
          where: { userId, isRead: false, type: 'FOLLOW' },
        }),
        this.prisma.notification.count({
          where: { userId, isRead: false, type: 'ANSWER' },
        }),
        this.prisma.notification.count({
          where: { userId, isRead: false, type: 'MENTION' },
        }),
      ]);

    return {
      total,
      system,
      comment,
      like,
      follow,
      answer,
      mention,
    };
  }

  // 删除通知
  async delete(userId: string, notificationId: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification || notification.userId !== userId) {
      throw new NotFoundException('通知不存在');
    }

    await this.prisma.notification.delete({ where: { id: notificationId } });
    return { message: '通知删除成功' };
  }

  // 清空所有通知
  async clearAll(userId: string, type?: NotificationType) {
    const where: Prisma.NotificationWhereInput = { userId: { equals: userId } };
    if (type) {
      where.type = { equals: type as any };
    }

    await this.prisma.notification.deleteMany({ where });
    return { message: '通知已清空' };
  }
}
