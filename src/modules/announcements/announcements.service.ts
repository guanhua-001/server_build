import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';

@Injectable()
export class AnnouncementsService {
  constructor(private prisma: PrismaService) {}

  async create(createAnnouncementDto: CreateAnnouncementDto) {
    return this.prisma.announcement.create({
      data: createAnnouncementDto,
    });
  }

  async findAll(page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [announcements, total] = await Promise.all([
      this.prisma.announcement.findMany({
        where: { isPublished: true },
        skip,
        take: limit,
        orderBy: [{ isTop: 'desc' }, { publishedAt: 'desc' }],
      }),
      this.prisma.announcement.count({ where: { isPublished: true } }),
    ]);

    return {
      data: announcements,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const announcement = await this.prisma.announcement.findUnique({
      where: { id },
      include: {
        institution: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            address: true,
            workTime: true,
            region: true,
            city: true,
          },
        },
      },
    });

    if (!announcement) {
      throw new NotFoundException('公告不存在');
    }

    return announcement;
  }

  async update(
    id: string,
    updateAnnouncementDto: Partial<CreateAnnouncementDto>,
  ) {
    const announcement = await this.prisma.announcement.findUnique({
      where: { id },
    });

    if (!announcement) {
      throw new NotFoundException('公告不存在');
    }

    return this.prisma.announcement.update({
      where: { id },
      data: updateAnnouncementDto,
    });
  }

  async remove(id: string) {
    const announcement = await this.prisma.announcement.findUnique({
      where: { id },
    });

    if (!announcement) {
      throw new NotFoundException('公告不存在');
    }

    await this.prisma.announcement.delete({
      where: { id },
    });

    return { message: '公告删除成功' };
  }

  // 获取最新公告
  async getLatestAnnouncements(limit = 3) {
    const where = { isPublished: true };
    
    const [announcements, total] = await Promise.all([
      this.prisma.announcement.findMany({
        where,
        take: limit,
        orderBy: [{ isTop: 'desc' }, { publishedAt: 'desc' }],
        select: {
          id: true,
          title: true,
          description: true,
          content: true,
          isTop: true,
          publishedAt: true,
          institution: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      this.prisma.announcement.count({ where }),
    ]);

    return {
      data: announcements,
      meta: {
        total,
        page: 1,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
