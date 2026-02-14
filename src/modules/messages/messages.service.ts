import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma';
import { CreateMessageDto, QueryMessageDto } from './dto';

@Injectable()
export class MessagesService {
  constructor(private prisma: PrismaService) { }

  // 发送消息
  async send(senderId: string, createMessageDto: CreateMessageDto) {
    const { receiverId, content } = createMessageDto;

    // 检查接收者是否存在
    const receiver = await this.prisma.user.findUnique({
      where: { id: receiverId },
    });

    if (!receiver) {
      throw new NotFoundException('接收者不存在');
    }

    return this.prisma.message.create({
      data: {
        senderId,
        receiverId,
        content,
      },
      select: {
        id: true,
        senderId: true,
        receiverId: true,
        content: true,
        isRead: true,
        createdAt: true,
        sender: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
      },
    });
  }

  // 获取消息列表（与某个用户的对话）
  async getConversation(
    userId: string,
    otherUserId: string,
    query: QueryMessageDto,
  ) {
    const { page = 1, limit = 20 } = query;
    const skip = (page - 1) * limit;

    const [messages, total] = await Promise.all([
      this.prisma.message.findMany({
        where: {
          OR: [
            { senderId: userId, receiverId: otherUserId },
            { senderId: otherUserId, receiverId: userId },
          ],
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              avatar: true,
            },
          },
          receiver: {
            select: {
              id: true,
              name: true,
              avatar: true,
            },
          },
        },
      }),
      this.prisma.message.count({
        where: {
          OR: [
            { senderId: userId, receiverId: otherUserId },
            { senderId: otherUserId, receiverId: userId },
          ],
        },
      }),
    ]);

    return {
      data: messages,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // 获取对话列表
  async getConversations(userId: string) {
    // 获取所有与该用户相关的消息
    const messages = await this.prisma.message.findMany({
      where: {
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        senderId: true,
        receiverId: true,
        content: true,
        isRead: true,
        createdAt: true,
        sender: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            avatar: true,
          },
        },
      },
    });

    // 按对话用户分组，获取最新消息
    const conversationsMap = new Map();
    messages.forEach((message) => {
      const otherUserId =
        message.senderId === userId ? message.receiverId : message.senderId;
      if (!conversationsMap.has(otherUserId)) {
        conversationsMap.set(otherUserId, {
          user: message.senderId === userId ? message.receiver : message.sender,
          lastMessage: message,
          unreadCount: 0,
        });
      }
      if (!message.isRead && message.receiverId === userId) {
        const conv = conversationsMap.get(otherUserId);
        conv.unreadCount += 1;
      }
    });

    return Array.from(conversationsMap.values());
  }

  // 标记消息为已读
  async markAsRead(userId: string, messageId: string) {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      throw new NotFoundException('消息不存在');
    }

    if (message.receiverId !== userId) {
      throw new ForbiddenException('无权操作此消息');
    }

    return this.prisma.message.update({
      where: { id: messageId },
      data: { isRead: true },
    });
  }

  // 标记与某用户的所有消息为已读
  async markAllAsRead(userId: string, otherUserId: string) {
    await this.prisma.message.updateMany({
      where: {
        senderId: otherUserId,
        receiverId: userId,
        isRead: false,
      },
      data: { isRead: true },
    });

    return { message: '已全部标记为已读' };
  }

  // 获取未读消息数
  async getUnreadCount(userId: string) {
    const count = await this.prisma.message.count({
      where: {
        receiverId: userId,
        isRead: false,
      },
    });

    return { count };
  }

  // 删除消息
  async delete(userId: string, messageId: string) {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      throw new NotFoundException('消息不存在');
    }

    if (message.senderId !== userId && message.receiverId !== userId) {
      throw new ForbiddenException('无权删除此消息');
    }

    await this.prisma.message.delete({ where: { id: messageId } });
    return { message: '消息删除成功' };
  }
}
