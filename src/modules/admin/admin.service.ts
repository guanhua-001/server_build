import {
  Injectable,
  NotFoundException,
  BadRequestException,
  OnModuleInit,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Prisma,
  PrismaService,
  UserStatus,
  UserType,
  DockingStatus,
  EmailStatus,
  AdminStatus,
  AdminRole,
  MenuType,
  PermissionType,
} from '../prisma';
export type AdminMenuNode = {
  id: string;
  name: string;
  title: string;
  path: string | null;
  icon: string | null;
  type: MenuType;
  component: string | null;
  permissions: {
    id: string;
    code: string;
    name: string;
    type: PermissionType;
  }[];
  children: AdminMenuNode[];
};
import {
  QueryMemberDto,
  AuditMemberDto,
  QueryContentAuditDto,
  AuditContentDto,
  ContentType,
  QueryDockingRecordDto,
  QueryDockingEmailDto,
  UpdateDockingStatusDto,
  SendEmailDto,
  QueryAdminUserDto,
  QueryOperationLogDto,
  QueryApiOperationLogDto,
  QuerySecurityLogDto,
  CreateAdminUserDto,
  UpdateAdminUserDto,
  UpdateClaimNotificationTemplateDto,
  ResendFailedEmailDto,
  QueryEmailTemplateDto,
  CreateEmailTemplateDto,
  UpdateEmailTemplateDto,
  EmailTemplateType,
} from './dto';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { InstitutionsService } from '../institutions/institutions.service';
import { EmailService } from '../email/email.service';

@Injectable()
export class AdminService implements OnModuleInit {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private prisma: PrismaService,
    private institutionsService: InstitutionsService,
    private emailService: EmailService,
    private configService: ConfigService,
  ) { }

  async onModuleInit() {
    // 在应用启动时初始化默认邮件模板
    await this.initializeDefaultTemplates();
  }

  // ==================== 会员管理 ====================

  /**
   * 解析文本数组字段（从 JSON 字符串或单个字符串转换为数组）
   */
  private parseTextArray(raw?: string | null): string[] {
    if (!raw) return [];
    const s = String(raw).trim();
    if (!s) return [];
    if (s.startsWith('[')) {
      try {
        const v = JSON.parse(s);
        if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
      } catch {
        // ignore
      }
    }
    // 兼容旧数据：单个字符串
    return [s];
  }

  /**
   * 获取会员列表
   */
  async getMemberList(query: QueryMemberDto) {
    const { page = 1, limit = 10, keyword, userType, status } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {};

    if (keyword) {
      where.OR = [
        { name: { contains: keyword } },
        { email: { contains: keyword } },
        { phone: { contains: keyword } },
      ];
    }

    if (userType) {
      where.userType = { equals: userType as UserType };
    }

    if (status) {
      where.status = { equals: status as UserStatus };
    }

    const [members, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          phone: true,
          name: true,
          avatar: true,
          position: true,
          userType: true,
          status: true,
          lastLoginAt: true,
          lastLoginIp: true,
          createdAt: true,
          institutionProfile: {
            select: {
              id: true,
              name: true,
              region: true,
              level: true,
              logo: true,
              address: true,
              phone: true,
              email: true,
            },
          },
          companyInfo: {
            select: {
              id: true,
              companyName: true,
              creditCode: true,
              contactName: true,
              contactPhone: true,
              contactEmail: true,
            },
          },
          croInfo: {
            select: {
              id: true,
              organizationName: true,
              creditCode: true,
              contactName: true,
              contactPhone: true,
              contactEmail: true,
            },
          },
          smoInfo: {
            select: {
              id: true,
              organizationName: true,
              creditCode: true,
              contactName: true,
              contactPhone: true,
              contactEmail: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    // 统一机构名称字段
    const membersWithOrgName = members.map((member: any) => {
      let organizationName: string | null = null;

      switch (member.userType) {
        case UserType.MEDICAL_INSTITUTION:
          organizationName = member.institutionProfile?.name || null;
          break;
        case UserType.ENTERPRISE:
          organizationName = member.companyInfo?.companyName || null;
          break;
        case UserType.CRO:
          organizationName = member.croInfo?.organizationName || null;
          break;
        case UserType.SMO:
          organizationName = member.smoInfo?.organizationName || null;
          break;
        case UserType.SINGLE:
          organizationName = null;
          break;
      }

      return {
        ...member,
        organizationName,
      };
    });

    return {
      data: membersWithOrgName,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 获取会员详情（包含关联信息）
   */
  async getMemberDetail(id: string) {
    const member = await this.prisma.user.findUnique({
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
        status: true,
        lastLoginAt: true,
        lastLoginIp: true,
        createdAt: true,
        updatedAt: true,
        idCardFront: true,
        idCardBack: true,
        companyInfo: true,
        croInfo: true,
        smoInfo: true,
      },
    });

    if (!member) throw new NotFoundException('用户不存在');

    // 分别查询各个关联的计数
    const [
      postsCount,
      questionsCount,
      answersCount,
      commentsCount,
      favoritesCount,
    ] = await Promise.all([
      this.prisma.post.count({ where: { authorId: id } }),
      this.prisma.question.count({ where: { authorId: id } }),
      this.prisma.answer.count({ where: { authorId: id } }),
      this.prisma.comment.count({ where: { authorId: id } }),
      this.prisma.favorite.count({ where: { userId: id } }),
    ]);

    const memberWithCount = {
      ...member,
      _count: {
        posts: postsCount,
        questions: questionsCount,
        answers: answersCount,
        comments: commentsCount,
        favorites: favoritesCount,
      },
    };

    // 解析 SMO 信息中的数组字段
    if (memberWithCount.smoInfo) {
      const smoInfo = memberWithCount.smoInfo as any;
      memberWithCount.smoInfo = {
        ...smoInfo,
        businessLicense: this.parseTextArray(smoInfo.businessLicense),
        authorizationLetter: this.parseTextArray(smoInfo.authorizationLetter),
      };
    }

    // 解析 CRO 信息中的数组字段
    if (memberWithCount.croInfo) {
      const croInfo = memberWithCount.croInfo as any;
      memberWithCount.croInfo = {
        ...croInfo,
        gcpProof: this.parseTextArray(croInfo.gcpProof),
        labCert: this.parseTextArray(croInfo.labCert),
      };
    }

    // 医疗机构账号
    if (memberWithCount.userType === UserType.MEDICAL_INSTITUTION) {
      const institutionProfile = await this.institutionsService.getWebInstitutionDetail(
        memberWithCount.id,
      );

      return {
        ...memberWithCount,
        institutionProfile,
      };
    }

    return memberWithCount;
  }

  /**
   * 获取待审核会员列表
   */
  async getPendingMembers(query: QueryMemberDto) {
    const { page = 1, limit = 10, keyword, userType } = query;
    const skip = (page - 1) * limit;

    // 先查询所有待审核的 UserAudit 记录
    const auditWhere: Prisma.UserAuditWhereInput = {
      status: 'PENDING',
    };

    const audits = await this.prisma.userAudit.findMany({
      where: auditWhere,
      select: { userId: true },
    });

    const userIds = audits.map((audit) => audit.userId);

    // 如果没有待审核记录，直接返回空结果
    if (userIds.length === 0) {
      return {
        data: [],
        total: 0,
        page,
        limit,
        totalPages: 0,
      };
    }

    // 构建 User 查询条件
    const userWhere: Prisma.UserWhereInput = {
      id: { in: userIds },
      ...(keyword && {
        OR: [
          { name: { contains: keyword } },
          { email: { contains: keyword } },
          { phone: { contains: keyword } },
        ],
      }),
      ...(userType && { userType: userType as any }),
    };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where: userWhere,
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          phone: true,
          name: true,
          avatar: true,
          position: true,
          userType: true,
          status: true,
          createdAt: true,
          companyInfo: {
            select: {
              companyName: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where: userWhere }),
    ]);

    // 获取对应的审核记录信息
    const auditMap = new Map(
      (
        await this.prisma.userAudit.findMany({
          where: {
            userId: { in: users.map((u) => u.id) },
            status: 'PENDING',
          },
        })
      ).map((audit) => [audit.userId, audit]),
    );

    // 合并用户信息和审核信息
    const members = users.map((user) => {
      const audit = auditMap.get(user.id);
      return {
        ...user,
        company: user.companyInfo?.companyName || null,
        auditId: audit?.id,
        auditReason: audit?.reason,
        auditStatus: audit?.status,
        auditedAt: audit?.auditedAt,
      };
    });

    return {
      data: members,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 审核会员
   */
  async auditMember(id: string, dto: AuditMemberDto, adminId: string) {
    // 查找用户
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 创建新的审核记录
    const auditStatus = dto.status === 'APPROVED' ? 'APPROVED' : 'REJECTED';
    await this.prisma.userAudit.create({
      data: {
        userId: id,
        status: auditStatus,
        reason: dto.reason,
        auditorId: adminId,
        auditedAt: new Date(),
      },
    });

    // 根据审核结果更新用户状态
    // APPROVED: 激活用户（如果之前被禁用，可以重新激活）
    // REJECTED: 禁用用户（复审时禁用已激活的用户）
    const newUserStatus = dto.status === 'APPROVED' ? 'ACTIVE' : 'BANNED';
    await this.prisma.user.update({
      where: { id },
      data: { status: newUserStatus },
    });

    // 记录操作日志
    const operationType = dto.status === 'APPROVED'
      ? (user.status === 'ACTIVE' ? '复审通过（重新激活）' : '审核通过')
      : (user.status === 'ACTIVE' ? '复审拒绝（禁用用户）' : '审核拒绝');

    await this.logOperation(
      adminId,
      '会员管理',
      operationType,
      id,
      dto.reason,
    );

    return {
      message: dto.status === 'APPROVED'
        ? '用户已激活'
        : '用户已禁用'
    };
  }

  /**
   * 更新会员状态（启用/禁用/加入黑名单）
   */
  async updateMemberStatus(id: string, status: string, adminId: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    await this.prisma.user.update({
      where: { id },
      data: { status: status as any },
    });

    const actionText = status === 'ACTIVE' ? '启用会员' : status === 'BANNED' ? '加入黑名单' : '禁用会员';
    await this.logOperation(
      adminId,
      '会员管理',
      actionText,
      id,
    );

    return { id, status, message: '状态更新成功' };
  }

  /**
   * 获取评论列表
   */
  async getCommentList(query: { page?: number; limit?: number; keyword?: string; postId?: string; authorId?: string }) {
    // 确保 page 和 limit 是数字类型
    const page = typeof query.page === 'string' ? parseInt(query.page, 10) : (query.page || 1);
    const limit = typeof query.limit === 'string' ? parseInt(query.limit, 10) : (query.limit || 10);
    const { keyword, postId, authorId } = query;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (keyword) {
      where.content = { contains: keyword };
    }

    if (postId) {
      where.postId = postId;
    }

    if (authorId) {
      where.authorId = authorId;
    }

    const [comments, total] = await Promise.all([
      this.prisma.comment.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          content: true,
          likeCount: true,
          createdAt: true,
          updatedAt: true,
          post: {
            select: {
              id: true,
              title: true,
            },
          },
          author: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
            },
          },
          parentId: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.comment.count({ where }),
    ]);

    return {
      data: comments,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 删除评论
   */
  async deleteComment(id: string, adminId: string) {
    const comment = await this.prisma.comment.findUnique({ where: { id } });
    if (!comment) {
      throw new NotFoundException('评论不存在');
    }

    await this.prisma.comment.delete({ where: { id } });

    await this.logOperation(
      adminId,
      '评论管理',
      '删除评论',
      id,
    );

    return { message: '评论已删除' };
  }

  // ==================== 内容审核 ====================

  /**
   * 获取内容审核列表
   */
  async getContentAuditList(query: QueryContentAuditDto) {
    const { page = 1, limit = 10, contentType, keyword, status } = query;
    const skip = (page - 1) * limit;

    const results: any[] = [];
    let total = 0;

    // 当查询所有类型时，需要查询更多数据以便合并后排序分页
    const queryLimit = contentType ? limit : limit * 10; // 查询所有类型时取更多数据

    // 根据内容类型查询不同的表
    if (!contentType || contentType === ContentType.POST) {
      // 排除 QA 类型的 Post，因为 QA 类型会同时创建 Question，避免重复审核
      const whereClause: any = {
        category: { not: 'QA' }, // 排除 QA 类型的 Post
      };
      if (keyword) {
        whereClause.title = { contains: keyword };
      }

      const [posts, postCount] = await Promise.all([
        this.prisma.post.findMany({
          where: whereClause,
          skip: contentType === ContentType.POST ? skip : 0,
          take: contentType === ContentType.POST ? limit : queryLimit,
          select: {
            id: true,
            title: true,
            content: true,
            category: true,
            isPublished: true,
            createdAt: true,
            author: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.post.count({
          where: whereClause,
        }),
      ]);

      // 获取所有帖子的审核状态
      const postIds = posts.map((p) => p.id);
      const postAudits = await this.prisma.contentAudit.findMany({
        where: {
          contentType: 'POST',
          contentId: { in: postIds },
        },
        orderBy: { createdAt: 'desc' },
      });

      // 创建审核状态映射
      const postAuditMap = new Map<string, any>();
      postAudits.forEach((audit) => {
        if (!postAuditMap.has(audit.contentId)) {
          postAuditMap.set(audit.contentId, {
            status: audit.status,
            reason: audit.reason,
            auditedAt: audit.auditedAt,
          });
        }
      });

      results.push(
        ...posts.map((p) => ({
          ...p,
          contentType: 'POST',
          auditStatus: postAuditMap.get(p.id)?.status || (p.isPublished ? 'APPROVED' : 'PENDING'),
          auditReason: postAuditMap.get(p.id)?.reason,
          auditedAt: postAuditMap.get(p.id)?.auditedAt,
        })),
      );
      if (contentType === ContentType.POST) total = postCount;
    }

    if (!contentType || contentType === ContentType.QUESTION) {
      const [questions, questionCount] = await Promise.all([
        this.prisma.question.findMany({
          where: keyword ? { title: { contains: keyword } } : {},
          skip: contentType === ContentType.QUESTION ? skip : 0,
          take: contentType === ContentType.QUESTION ? limit : queryLimit,
          select: {
            id: true,
            title: true,
            content: true,
            isResolved: true,
            createdAt: true,
            author: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.question.count({
          where: keyword ? { title: { contains: keyword } } : {},
        }),
      ]);

      // 获取所有问题的审核状态
      const questionIds = questions.map((q) => q.id);
      const audits = await this.prisma.contentAudit.findMany({
        where: {
          contentType: 'QUESTION',
          contentId: { in: questionIds },
        },
        orderBy: { createdAt: 'desc' },
      });

      // 创建审核状态映射（每个问题取最新的审核记录）
      const auditMap = new Map<string, any>();
      audits.forEach((audit) => {
        if (!auditMap.has(audit.contentId)) {
          auditMap.set(audit.contentId, {
            status: audit.status,
            reason: audit.reason,
            auditedAt: audit.auditedAt,
          });
        }
      });

      results.push(
        ...questions.map((q) => ({
          ...q,
          contentType: 'QUESTION',
          auditStatus: auditMap.get(q.id)?.status || 'PENDING',
          auditReason: auditMap.get(q.id)?.reason,
          auditedAt: auditMap.get(q.id)?.auditedAt,
        })),
      );
      if (contentType === ContentType.QUESTION) total = questionCount;
    }

    if (!contentType || contentType === ContentType.NEWS) {
      const [news, newsCount] = await Promise.all([
        this.prisma.news.findMany({
          where: keyword ? { title: { contains: keyword } } : {},
          skip: contentType === ContentType.NEWS ? skip : 0,
          take: contentType === ContentType.NEWS ? limit : queryLimit,
          select: {
            id: true,
            title: true,
            summary: true,
            content: true,
            isPublished: true,
            createdAt: true,
            author: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.news.count({
          where: keyword ? { title: { contains: keyword } } : {},
        }),
      ]);

      // 获取所有行业资讯的审核状态
      const newsIds = news.map((n) => n.id);
      const newsAudits = await this.prisma.contentAudit.findMany({
        where: {
          contentType: 'NEWS',
          contentId: { in: newsIds },
        },
        orderBy: { createdAt: 'desc' },
      });

      // 创建审核状态映射
      const newsAuditMap = new Map<string, any>();
      newsAudits.forEach((audit) => {
        if (!newsAuditMap.has(audit.contentId)) {
          newsAuditMap.set(audit.contentId, {
            status: audit.status,
            reason: audit.reason,
            auditedAt: audit.auditedAt,
          });
        }
      });

      results.push(
        ...news.map((n) => ({
          ...n,
          contentType: 'NEWS',
          auditStatus: newsAuditMap.get(n.id)?.status || (n.isPublished ? 'APPROVED' : 'PENDING'),
          auditReason: newsAuditMap.get(n.id)?.reason,
          auditedAt: newsAuditMap.get(n.id)?.auditedAt,
        })),
      );
      if (contentType === ContentType.NEWS) total = newsCount;
    }

    // 根据状态过滤结果
    // 如果没有指定状态，默认只查询待审核的内容（不显示已审核通过的）
    let filteredResults = results;
    const filterStatus = status || 'PENDING'; // 默认只查询待审核的内容
    filteredResults = results.filter((item) => {
      const itemStatus = item.auditStatus || (item.isPublished ? 'APPROVED' : 'PENDING');
      return itemStatus === filterStatus;
    });

    // 当查询所有类型时，合并后按创建时间降序排序，然后分页
    if (!contentType) {
      // 按 createdAt 降序排序（最新的在前面）
      filteredResults.sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
        return dateB - dateA;
      });

      total = filteredResults.length;
      // 分页
      const paginatedResults = filteredResults.slice(skip, skip + limit);

      return {
        data: paginatedResults,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    }

    // 对于单个内容类型，由于已经根据状态过滤，需要重新计算总数和分页
    total = filteredResults.length;
    // 重新分页
    const paginatedResults = filteredResults.slice(skip, skip + limit);
    return {
      data: paginatedResults,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 审核/下架内容
   */
  async auditContent(
    contentType: string,
    contentId: string,
    dto: AuditContentDto,
    adminId: string,
  ) {
    const isPublished = dto.status === 'APPROVED';
    // 下架时设置为 PENDING（待审核），而不是 REJECTED
    const auditStatus = dto.status === 'APPROVED' ? 'APPROVED' : dto.status === 'REJECTED' ? 'REJECTED' : 'PENDING';

    switch (contentType.toUpperCase()) {
      case 'POST':
        await this.prisma.post.update({
          where: { id: contentId },
          data: { isPublished },
        });
        break;
      case 'NEWS':
        await this.prisma.news.update({
          where: { id: contentId },
          data: {
            isPublished,
            ...(isPublished ? { publishedAt: new Date() } : {}),
          },
        });
        break;
      case 'ANNOUNCEMENT':
        await this.prisma.announcement.update({
          where: { id: contentId },
          data: {
            isPublished,
            ...(isPublished ? { publishedAt: new Date() } : {}),
          },
        });
        break;
      case 'QUESTION':
        // 问题审核：如果通过，需要同时更新对应的 Post（如果存在）的发布状态
        const question = await this.prisma.question.findUnique({
          where: { id: contentId },
        });

        if (question) {
          if (isPublished) {
            // 查找对应的 QA 类型的 Post（通过 title、authorId 和 category 匹配）
            const post = await this.prisma.post.findFirst({
              where: {
                category: 'QA',
                authorId: question.authorId,
                title: question.title,
                createdAt: {
                  gte: new Date(question.createdAt.getTime() - 1000), // 允许1秒误差
                  lte: new Date(question.createdAt.getTime() + 1000),
                },
              },
            });
            if (post) {
              // 更新对应的 Post 为已发布
              await this.prisma.post.update({
                where: { id: post.id },
                data: { isPublished: true },
              });
            }
          } else {
            // 审核不通过，删除 Question 和对应的 Post
            const post = await this.prisma.post.findFirst({
              where: {
                category: 'QA',
                authorId: question.authorId,
                title: question.title,
                createdAt: {
                  gte: new Date(question.createdAt.getTime() - 1000),
                  lte: new Date(question.createdAt.getTime() + 1000),
                },
              },
            });
            if (post) {
              await this.prisma.post.delete({ where: { id: post.id } });
            }
            await this.prisma.question.delete({ where: { id: contentId } });
          }
        }
        break;
      case 'COMMENT':
        await this.prisma.comment.delete({ where: { id: contentId } });
        break;
      default:
        throw new BadRequestException('无效的内容类型');
    }

    // 创建或更新 ContentAudit 记录
    // 先查找是否已存在审核记录
    const existingAudit = await this.prisma.contentAudit.findFirst({
      where: {
        contentType: contentType.toUpperCase(),
        contentId: contentId,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existingAudit) {
      // 更新现有记录
      await this.prisma.contentAudit.update({
        where: { id: existingAudit.id },
        data: {
          status: auditStatus,
          reason: dto.reason,
          auditorId: adminId,
          auditedAt: new Date(),
        },
      });
    } else {
      // 创建新记录
      await this.prisma.contentAudit.create({
        data: {
          contentType: contentType.toUpperCase(),
          contentId: contentId,
          status: auditStatus,
          reason: dto.reason,
          auditorId: adminId,
          auditedAt: new Date(),
        },
      });
    }

    await this.logOperation(
      adminId,
      '内容审核',
      dto.status === 'APPROVED' ? '审核通过' : dto.status === 'PENDING' ? '下架内容（待审核）' : '拒绝内容',
      `${contentType}:${contentId}`,
      dto.reason,
    );

    return {
      message: dto.status === 'APPROVED'
        ? '内容已通过'
        : dto.status === 'PENDING'
          ? '内容已下架，状态已改为待审核'
          : '内容已拒绝'
    };
  }

  // ==================== 对接管理 ====================

  /**
   * 获取对接记录列表
   */
  async getDockingRecordList(query: QueryDockingRecordDto) {
    const { page = 1, limit = 10, status, keyword, projectId } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.DockingRecordWhereInput = {};

    if (status) {
      where.status = { equals: status as DockingStatus };
    }

    if (projectId) {
      where.projectId = { equals: projectId };
    }

    if (keyword) {
      where.OR = [
        { title: { contains: keyword } },
        { contactName: { contains: keyword } },
      ];
    }

    const [records, total] = await Promise.all([
      this.prisma.dockingRecord.findMany({
        where,
        skip,
        take: limit,
        include: {
          project: {
            select: {
              id: true,
              title: true,
              projectNo: true,
              sponsorId: true,
              contactPhone: true,
              contactEmail: true,
              contactCompanyName: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.dockingRecord.count({ where }),
    ]);

    // 批量获取所有需要的机构ID和用户ID
    const institutionIds = records
      .map((r) => r.institutionId)
      .filter((id): id is string => id !== null && id !== '');
    const researcherIds = records
      .map((r) => r.researcherId)
      .filter((id): id is string => id !== null && id !== '');
    const sponsorIds = records
      .map((r) => r.sponsorId)
      .filter((id): id is string => id !== null && id !== '');

    // 批量查询机构信息（通过机构ID）
    const institutionsById = institutionIds.length > 0
      ? await this.prisma.institution.findMany({
        where: { id: { in: institutionIds } },
        select: { id: true, name: true, phone: true, email: true },
      })
      : [];
    const institutionsMapById = new Map(institutionsById.map((i) => [i.id, i]));

    // 批量查询机构信息（通过用户ID）
    const institutionsByUserId = researcherIds.length > 0
      ? await this.prisma.institution.findMany({
        where: { userId: { in: researcherIds } },
        select: { id: true, name: true, userId: true, phone: true, email: true },
      })
      : [];
    const institutionsMapByUserId = new Map(
      institutionsByUserId.map((i) => [i.userId, i])
    );

    // 批量查询企业信息
    const companies = sponsorIds.length > 0
      ? await this.prisma.companyInfo.findMany({
        where: { userId: { in: sponsorIds } },
        select: { id: true, companyName: true, userId: true, contactPhone: true, contactEmail: true },
      })
      : [];
    const companiesMap = new Map(companies.map((c) => [c.userId, c]));

    // 如果企业信息查询结果为空，尝试从 User 表查询用户信息作为备选
    // 获取没有 companyInfo 的 sponsorIds
    const missingSponsorIds = sponsorIds.filter(id => !companiesMap.has(id));
    let usersMap = new Map<string, { id: string; name: string; email: string; phone: string | null }>();
    if (missingSponsorIds.length > 0) {
      const users = await this.prisma.user.findMany({
        where: {
          id: { in: missingSponsorIds },
          userType: 'ENTERPRISE',
        },
        select: { id: true, name: true, email: true, phone: true },
      });
      usersMap = new Map(users.map((u) => [u.id, u]));
    }

    // 组装数据
    const recordsWithDetails = records.map((record) => {
      // 获取申请者机构信息
      let institutionInfo: { id: string; name: string; phone?: string | null; email?: string | null } | null = null;
      if (record.institutionId) {
        const inst = institutionsMapById.get(record.institutionId);
        if (inst) {
          institutionInfo = {
            id: inst.id,
            name: inst.name,
            phone: inst.phone || null,
            email: inst.email || null,
          };
        }
      } else if (record.researcherId) {
        const inst = institutionsMapByUserId.get(record.researcherId);
        if (inst) {
          institutionInfo = {
            id: inst.id,
            name: inst.name,
            phone: inst.phone || null,
            email: inst.email || null,
          };
        }
      }

      // 获取项目发起方企业信息
      let companyInfo: { id: string; companyName: string; contactPhone?: string | null; contactEmail?: string | null } | null = null;

      // 优先从 companyInfo 表查询
      const company = companiesMap.get(record.sponsorId);
      if (company) {
        companyInfo = {
          id: company.id,
          companyName: company.companyName,
          contactPhone: company.contactPhone || null,
          contactEmail: company.contactEmail || null,
        };
      } else if (record.sponsorId && usersMap.has(record.sponsorId)) {
        // 如果没有 companyInfo，但从 User 表找到了企业用户，使用用户名称作为企业名称
        const user = usersMap.get(record.sponsorId)!;
        companyInfo = {
          id: user.id,
          companyName: user.name || user.email || '未知企业',
          contactPhone: user.phone || null,
          contactEmail: user.email || null,
        };
      }

      // 如果电话或邮箱仍为空，尝试从项目信息中获取
      if (companyInfo && (!companyInfo.contactPhone || !companyInfo.contactEmail)) {
        if (record.project?.contactPhone && !companyInfo.contactPhone) {
          companyInfo.contactPhone = record.project.contactPhone;
        }
        if (record.project?.contactEmail && !companyInfo.contactEmail) {
          companyInfo.contactEmail = record.project.contactEmail;
        }
        if (record.project?.contactCompanyName && !companyInfo.companyName) {
          companyInfo.companyName = record.project.contactCompanyName;
        }
      } else if (!companyInfo && record.project) {
        // 如果完全没有 companyInfo，但项目有联系人信息，使用项目信息
        companyInfo = {
          id: record.sponsorId,
          companyName: record.project.contactCompanyName || '未知企业',
          contactPhone: record.project.contactPhone || null,
          contactEmail: record.project.contactEmail || null,
        };
      }

      return {
        ...record,
        institution: institutionInfo,
        company: companyInfo,
      };
    });

    return {
      data: recordsWithDetails,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 更新对接状态
   */
  async updateDockingStatus(
    id: string,
    dto: UpdateDockingStatusDto,
    adminId: string,
  ) {
    const record = await this.prisma.dockingRecord.findUnique({
      where: { id },
    });
    if (!record) {
      throw new NotFoundException('对接记录不存在');
    }

    // 获取操作人信息
    const operator = await this.prisma.user.findUnique({
      where: { id: adminId },
      select: { name: true },
    });

    // 如果状态发生变化，保存旧状态和备注到历史记录
    const oldStatus = record.status;
    const oldRemark = record.remark;
    const statusChanged = oldStatus !== dto.status;
    const remarkChanged = oldRemark !== (dto.remark || record.remark);

    // 如果状态或备注发生变化，创建历史记录
    if (statusChanged || remarkChanged) {
      // 获取最新的历史记录作为父级（用于构建树状结构）
      const latestHistory = await (this.prisma as any).dockingStatusHistory.findFirst({
        where: { dockingRecordId: id },
        orderBy: { createdAt: 'desc' },
      });

      // 创建新的历史记录
      await (this.prisma as any).dockingStatusHistory.create({
        data: {
          dockingRecordId: id,
          parentId: latestHistory?.id || null, // 如果有父级，建立树状关系
          status: oldStatus, // 保存旧状态
          remark: oldRemark || null, // 保存旧备注
          operatorId: adminId,
          operatorName: operator?.name || null,
        },
      });
    }

    // 更新对接记录的状态和备注
    await this.prisma.dockingRecord.update({
      where: { id },
      data: {
        status: dto.status,
        remark: dto.remark || record.remark,
      },
    });

    // 如果选择发送邮件给医疗机构，则发送邮件推送企业需求
    if (dto.sendEmailToInstitution && record.contactEmail) {
      try {
        // 获取对接记录的详细信息
        const dockingRecordWithDetails = await this.prisma.dockingRecord.findUnique({
          where: { id },
          select: {
            id: true,
            projectId: true,
            institutionId: true,
            sponsorId: true,
            researcherId: true,
            status: true,
            title: true,
            description: true,
            contactName: true,
            contactPhone: true,
            contactEmail: true,
            remark: true,
            createdAt: true,
            updatedAt: true,
            project: {
              select: {
                id: true,
                title: true,
                introduction: true,
                indications: true,
                progress: true,
                trialCategory: true,
                centerCount: true,
                drugName: true,
                drugType: true,
                contactName: true,
                contactPhone: true,
                contactCompanyName: true,
                contactEmail: true,
                contactPosition: true,
              },
            },
          },
        });

        if (dockingRecordWithDetails?.project) {
          const project = dockingRecordWithDetails.project;
          // 查询 institution 信息以获取 email
          const institution = dockingRecordWithDetails.institutionId
            ? await this.prisma.institution.findUnique({
              where: { id: dockingRecordWithDetails.institutionId },
              select: { id: true, name: true, email: true },
            })
            : null;

          const institutionEmail = institution?.email || null;
          const institutionName = institution?.name || '医疗机构';

          // 检查机构邮箱是否存在
          if (!institutionEmail) {
            throw new BadRequestException('机构邮箱不存在，无法发送需求推送邮件');
          }

          // 生成 claimToken 并保存到数据库
          const claimToken = randomBytes(32).toString('hex');
          await this.prisma.dockingRecord.update({
            where: { id: id },
            data: { claimToken },
          });

          // 生成邮件内容（从模板读取）
          const { subject: emailSubject, content: emailContent } = await this.generateProjectDemandEmail({
            projectTitle: project.title,
            projectIntroduction: project.introduction || '',
            indications: project.indications || '',
            progress: project.progress || '',
            trialCategory: project.trialCategory || '',
            centerCount: project.centerCount || 0,
            drugName: project.drugName || '',
            drugType: project.drugType || '',
            companyName: project.contactCompanyName || '',
            companyContact: project.contactName || '',
            companyPhone: project.contactPhone || '',
            companyEmail: project.contactEmail || '',
            companyPosition: project.contactPosition || '',
            institutionName,
            remark: dto.remark || '',
            recordId: id,
            claimToken,
          });

          // 发送邮件
          await this.emailService.sendGenericEmail({
            to: institutionEmail,
            subject: emailSubject,
            html: emailContent,
          });

          // 创建邮件记录
          await this.prisma.dockingEmail.create({
            data: {
              dockingRecordId: id,
              templateType: 'PROJECT_DEMAND_PUSH',
              subject: emailSubject,
              content: emailContent,
              recipients: institutionEmail,
              status: 'SENT',
              sentAt: new Date(),
            },
          });

          await this.logOperation(
            adminId,
            '对接管理',
            '发送需求推送邮件',
            id,
            `向 ${institutionName} (${institutionEmail}) 发送企业需求推送邮件`,
          );
        }
      } catch (error) {
        console.error('发送邮件失败:', error);
        await this.logOperation(
          adminId,
          '对接管理',
          '发送需求推送邮件失败',
          id,
          `错误: ${error instanceof Error ? error.message : '未知错误'}`,
        );
      }
    }

    await this.logOperation(
      adminId,
      '对接管理',
      '更新状态',
      id,
      `状态从 ${oldStatus} 变更为: ${dto.status}`,
    );

    return { message: '状态更新成功' };
  }

  /**
   * 替换邮件模板变量
   */
  private replaceTemplateVariables(template: string, variables: Record<string, any>): string {
    let result = template;
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`{{${key}}}`, 'g');
      result = result.replace(regex, value ?? '');
    }
    return result;
  }

  /**
   * 为邮件内容添加样式：浅灰色背景、标题颜色、分割线、温馨提示浅黄色背景
   */
  private applyEmailStyles(content: string): string {
    // 如果内容已经包含完整的 HTML 结构（有 <html> 或 <body> 标签），直接处理内容部分
    const hasFullHtml = content.includes('<html') || content.includes('<!DOCTYPE');

    // 提取 body 内容或整个内容
    let bodyContent = content;
    if (hasFullHtml) {
      // 提取 body 标签内的内容
      const bodyMatch = content.match(/<body[^>]*>([\s\S]*)<\/body>/i);
      if (bodyMatch) {
        bodyContent = bodyMatch[1];
      }
    }

    // 1. 为标题添加蓝色样式（匹配 h1-h6 标签）
    bodyContent = bodyContent.replace(
      /<(h[1-6])([^>]*)>([^<]+)<\/h[1-6]>/gi,
      (match, tag, attrs, text) => {
        // 如果已经有 style 属性，追加颜色；否则添加 style 属性
        if (attrs.includes('style=')) {
          return `<${tag}${attrs.replace(/style="([^"]*)"/i, (m, styles) => {
            // 如果已经有 color，替换；否则追加
            if (styles.includes('color:')) {
              return `style="${styles.replace(/color:\s*[^;]+/i, 'color: #1890ff')}"`;
            }
            return `style="${styles}; color: #1890ff"`;
          })}>${text}</${tag}>`;
        } else {
          return `<${tag}${attrs} style="color: #1890ff; text-decoration: underline;">${text}</${tag}>`;
        }
      }
    );

    // 2. 为包含"项目基本信息"、"药物信息"、"企业联系方式"等标题的文本添加蓝色样式
    bodyContent = bodyContent.replace(
      /(项目基本信息|药物信息|企业联系方式|机构基本信息|备案信息|资质信息|联系方式)([：:])/g,
      '<span style="color: #1890ff; text-decoration: underline; font-weight: bold;">$1</span>$2'
    );

    // 3. 为温馨提示区域添加浅黄色背景
    // 匹配包含"温馨提示"的段落或 div
    bodyContent = bodyContent.replace(
      /(?:<p[^>]*>|<div[^>]*>)([^<]*温馨提示[^<]*)(?:<\/p>|<\/div>)/gi,
      (match, text) => {
        // 检查是否已经有背景色样式
        if (match.includes('background') || match.includes('bgColor')) {
          return match; // 如果已有背景色，不处理
        }
        // 添加浅黄色背景
        if (match.startsWith('<p')) {
          return match.replace(/<p([^>]*)>/, '<p$1 style="background-color: #fff3cd; padding: 15px; border-radius: 6px; margin: 20px 0;">');
        } else if (match.startsWith('<div')) {
          return match.replace(/<div([^>]*)>/, '<div$1 style="background-color: #fff3cd; padding: 15px; border-radius: 6px; margin: 20px 0;">');
        }
        return match;
      }
    );

    // 4. 为整个内容区域添加浅灰色背景（如果还没有）
    if (!bodyContent.includes('background-color') && !bodyContent.includes('background:')) {
      // 查找主要的容器 div 或 body
      if (bodyContent.includes('<div')) {
        // 为第一个主要 div 添加背景色
        bodyContent = bodyContent.replace(
          /(<div[^>]*class="[^"]*content[^"]*"[^>]*>)/i,
          (match) => {
            if (match.includes('style=')) {
              return match.replace(/style="([^"]*)"/i, (m, styles) => {
                if (styles.includes('background')) return m;
                return `style="${styles}; background-color: #f5f5f5;"`;
              });
            }
            return match.replace('>', ' style="background-color: #f5f5f5; padding: 20px;">');
          }
        );
      }
    }

    // 5. 添加分割线样式（为 hr 标签或特定分隔符添加样式）
    bodyContent = bodyContent.replace(
      /<hr([^>]*)>/gi,
      (match, attrs) => {
        if (attrs.includes('style=')) {
          return match.replace(/style="([^"]*)"/i, (m, styles) => {
            if (styles.includes('border')) return m;
            return `style="${styles}; border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;"`;
          });
        }
        return '<hr style="border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;">';
      }
    );

    // 如果原内容有完整的 HTML 结构，替换 body 内容；否则返回处理后的内容
    if (hasFullHtml) {
      return content.replace(/<body[^>]*>([\s\S]*)<\/body>/i, (match) => {
        return match.replace(/(<body[^>]*>)([\s\S]*)(<\/body>)/i, `$1${bodyContent}$3`);
      });
    }

    // 如果没有完整的 HTML 结构，包装成完整的 HTML
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: Arial, "Microsoft YaHei", sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background-color: #f5f5f5;
    }
    .content {
      background-color: #f5f5f5;
      padding: 20px;
    }
    h1, h2, h3, h4, h5, h6 {
      color: #1890ff;
      text-decoration: underline;
    }
    .tip-box {
      background-color: #fff3cd;
      padding: 15px;
      border-radius: 6px;
      margin: 20px 0;
    }
    hr {
      border: none;
      border-top: 1px solid #e0e0e0;
      margin: 20px 0;
    }
  </style>
</head>
<body>
  <div class="content">
    ${bodyContent}
  </div>
</body>
</html>`;
  }

  /**
   * 生成企业需求推送邮件内容
   */
  private async generateProjectDemandEmail(data: {
    projectTitle: string;
    projectIntroduction: string;
    indications: string;
    progress: string;
    trialCategory: string;
    centerCount: number;
    drugName: string;
    drugType: string;
    companyName: string;
    companyContact: string;
    companyPhone: string;
    companyEmail: string;
    companyPosition: string;
    institutionName: string;
    remark: string;
    recordId: string;
    claimToken: string;
  }): Promise<{ subject: string; content: string }> {
    // 从数据库获取模板
    const template = await this.getDefaultEmailTemplate('PROJECT_DEMAND' as EmailTemplateType);

    // 准备模板变量
    const variables = {
      institutionName: data.institutionName,
      projectTitle: data.projectTitle,
      projectIntroduction: data.projectIntroduction || '',
      indications: data.indications || '',
      progress: data.progress || '',
      trialCategory: data.trialCategory || '',
      centerCount: data.centerCount > 0 ? `${data.centerCount}` : '',
      drugName: data.drugName || '',
      drugType: data.drugType || '',
      companyName: data.companyName,
      companyContact: data.companyContact || '',
      companyPosition: data.companyPosition || '',
      companyPhone: data.companyPhone || '',
      companyEmail: data.companyEmail || '',
      remark: data.remark || '',
      recordId: data.recordId,
      claimToken: data.claimToken,
      claimUrl: `${this.getFrontendUrl()}/claim/${data.recordId}?token=${data.claimToken}`,
    };

    if (!template) {
      throw new NotFoundException('项目需求推送邮件模板不存在，请先在模板管理中创建');
    }

    // 使用数据库模板
    const subject = this.replaceTemplateVariables(template.subject, variables);
    let content = this.replaceTemplateVariables(template.content, variables);


    content = content.replace(
      /<div[^>]*style="[^"]*text-align\s*:\s*center[^"]*"[^>]*>[\s\S]*?认领项目[\s\S]*?<\/div>/gi,
      ''
    );
    // 2. 匹配包含 claimUrl 变量的按钮链接
    content = content.replace(
      /<a[^>]*href="[^"]*\{\{claimUrl\}\}[^"]*"[^>]*>[\s\S]*?认领项目[\s\S]*?<\/a>/gi,
      ''
    );
    // 3. 匹配包含 "认领项目" 的按钮（更宽泛的匹配）
    content = content.replace(
      /<a[^>]*>[\s\S]*?认领项目[\s\S]*?<\/a>/gi,
      ''
    );
    // 清理可能留下的空行
    content = content.replace(/\n\s*\n\s*\n/g, '\n\n');

    // 动态拼接认领项目按钮到邮件尾部（在 footer 之前）
    const claimButtonHtml = `
      <div style="text-align: center; margin: 30px 0;">
        <a href="${variables.claimUrl}" 
           style="display: inline-block; padding: 12px 30px; background: #1890ff; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">
          认领项目
        </a>
      </div>
    `;

    // 在 footer 之前插入按钮（如果模板中有 footer，在 </div> 之前插入；否则在 </body> 之前插入）
    if (content.includes('<div class="footer">')) {
      content = content.replace('<div class="footer">', claimButtonHtml + '\n      <div class="footer">');
    } else if (content.includes('</body>')) {
      content = content.replace('</body>', claimButtonHtml + '\n  </body>');
    } else {
      // 如果找不到 footer 或 body，直接追加到内容末尾
      content = content + claimButtonHtml;
    }

    // 添加邮件样式：浅灰色背景、标题颜色、分割线、温馨提示浅黄色背景
    content = this.applyEmailStyles(content);

    return { subject, content };
  }

  /**
   * 获取前端URL
   * 优先级：环境变量 FRONTEND_URL > 服务器地址（从 PORT 和 HOST 构建）> 默认值
   * 自动处理末尾斜杠，避免拼接时出现双斜杠
   */
  private getFrontendUrl(): string {
    // 1. 优先使用环境变量配置的前端URL
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');
    if (frontendUrl) {
      // 去除末尾斜杠，避免拼接路径时出现双斜杠
      return frontendUrl.replace(/\/+$/, '');
    }

    // 2. 尝试从服务器配置构建（适用于前后端同域不同端口的情况）
    const serverHost = this.configService.get<string>('HOST', 'localhost');
    const serverPort = this.configService.get<number>('PORT', 3002);
    const frontendPort = this.configService.get<number>('FRONTEND_PORT', 3000);

    // 如果前后端在同一主机，使用相同协议和主机，不同端口
    const protocol = this.configService.get<string>('PROTOCOL', 'http');
    if (serverHost === 'localhost' || serverHost === '127.0.0.1') {
      return `${protocol}://${serverHost}:${frontendPort}`;
    }

    // 3. 生产环境：如果配置了域名，尝试从服务器地址推断前端地址
    // 例如：api.example.com -> www.example.com 或 example.com
    if (serverHost.includes('.')) {
      // 可以在这里添加域名推断逻辑
      // 例如：api.example.com -> example.com
      const domain = serverHost.replace(/^api\./, '').replace(/^api-/, '');
      return `${protocol}://${domain}`;
    }

    // 4. 默认值（已确保无末尾斜杠）
    return 'http://localhost:3000';
  }

  /**
   * 获取对接记录的状态历史（树状结构）
   */
  async getDockingStatusHistory(dockingRecordId: string) {
    const record = await this.prisma.dockingRecord.findUnique({
      where: { id: dockingRecordId },
    });
    if (!record) {
      throw new NotFoundException('对接记录不存在');
    }

    // 获取所有历史记录
    const allHistory = await (this.prisma as any).dockingStatusHistory.findMany({
      where: { dockingRecordId },
      orderBy: { createdAt: 'asc' },
    });

    // 将所有历史记录转换为扁平数组并按时间排序
    const flatHistory = allHistory.map((item) => ({
      id: item.id,
      status: item.status,
      remark: item.remark,
      operatorId: item.operatorId,
      operatorName: item.operatorName,
      createdAt: item.createdAt,
    }));

    // 将当前状态和备注也加入到历史记录中（作为最新的一条）
    const historyWithCurrent = [
      ...flatHistory,
      {
        id: 'current',
        status: record.status,
        remark: record.remark,
        operatorId: null,
        operatorName: null,
        createdAt: record.updatedAt || record.createdAt,
        isCurrent: true, // 标记为当前状态
      },
    ];

    // 按时间排序（从早到晚）
    historyWithCurrent.sort((a, b) => {
      const timeA = new Date(a.createdAt).getTime();
      const timeB = new Date(b.createdAt).getTime();
      return timeA - timeB;
    });

    return {
      dockingRecordId,
      history: historyWithCurrent,
    };
  }

  /**
   * 获取邮件通知列表
   */
  async getDockingEmailList(query: QueryDockingEmailDto) {
    const { page = 1, limit = 10, status, dockingRecordId } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.DockingEmailWhereInput = {};

    if (status) {
      where.status = { equals: status as EmailStatus };
    }

    if (dockingRecordId) {
      where.dockingRecordId = { equals: dockingRecordId };
    }

    const [emails, total] = await Promise.all([
      this.prisma.dockingEmail.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          dockingRecordId: true,
          templateType: true,
          subject: true,
          content: true,
          recipients: true,
          cc: true,
          status: true,
          sentAt: true,
          errorMsg: true,
          createdAt: true,
          updatedAt: true,
          dockingRecord: {
            select: { id: true, title: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.dockingEmail.count({ where }),
    ]);

    // 将 recipients 和 cc 从字符串转换为数组
    const formattedEmails = emails.map((email) => ({
      ...email,
      recipients: email.recipients
        ? (email.recipients.includes('[') ? JSON.parse(email.recipients) : email.recipients.split(',').map((r) => r.trim()).filter(Boolean))
        : [],
      cc: email.cc
        ? (email.cc.includes('[') ? JSON.parse(email.cc) : email.cc.split(',').map((c) => c.trim()).filter(Boolean))
        : [],
    }));

    return {
      data: formattedEmails,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 发送邮件
   */
  async sendEmail(dto: SendEmailDto, adminId: string) {
    // 创建邮件记录
    const email = await this.prisma.dockingEmail.create({
      data: {
        dockingRecordId: dto.dockingRecordId,
        subject: dto.subject,
        content: dto.content,
        recipients: Array.isArray(dto.recipients)
          ? dto.recipients.join(',')
          : dto.recipients,
        cc: dto.cc ? (Array.isArray(dto.cc) ? dto.cc.join(',') : dto.cc) : '',
        status: 'PENDING',
      },
    });

    try {
      // 使用 EmailService 发送邮件
      const info = await this.emailService.sendGenericEmail({
        to: dto.recipients,
        subject: dto.subject,
        html: dto.content,
        cc: dto.cc && dto.cc.length > 0 ? dto.cc : undefined,
      });

      // 更新邮件状态为已发送
      await this.prisma.dockingEmail.update({
        where: { id: email.id },
        data: {
          status: 'SENT',
          sentAt: new Date(),
          errorMsg: null,
        },
      });

      await this.logOperation(
        adminId,
        '对接管理',
        '发送邮件',
        email.id,
        `收件人: ${dto.recipients.join(', ')}`,
      );

      return { message: '邮件发送成功', id: email.id, messageId: info.messageId };
    } catch (error) {
      // 更新邮件状态为失败，并记录错误信息
      const errorMessage = error instanceof Error ? error.message : String(error);
      await this.prisma.dockingEmail.update({
        where: { id: email.id },
        data: {
          status: 'FAILED',
          errorMsg: errorMessage,
        },
      });

      await this.logOperation(
        adminId,
        '对接管理',
        '发送邮件失败',
        email.id,
        `错误: ${errorMessage}`,
      );

      // 抛出错误，让控制器层处理
      throw new BadRequestException(`邮件发送失败: ${errorMessage}`);
    }
  }

  /**
   * 重发失败邮件
   */
  async resendFailedEmail(id: string, dto: ResendFailedEmailDto, adminId: string) {
    const email = await this.prisma.dockingEmail.findUnique({
      where: { id },
    });

    if (!email) {
      throw new NotFoundException('邮件记录不存在');
    }

    if (email.status !== 'FAILED') {
      throw new BadRequestException('只能重发失败的邮件');
    }

    // 解析收件人和抄送列表
    const recipients = email.recipients
      ? (email.recipients.includes('[') ? JSON.parse(email.recipients) : email.recipients.split(',').map((r) => r.trim()).filter(Boolean))
      : [];
    const ccList = email.cc
      ? (email.cc.includes('[') ? JSON.parse(email.cc) : email.cc.split(',').map((c) => c.trim()).filter(Boolean))
      : [];

    // 如果修改了内容，使用新的内容
    const subject = dto.modifyContent && dto.subject ? dto.subject : email.subject;
    const content = dto.modifyContent && dto.content ? dto.content : email.content;

    // 更新邮件状态为待发送
    await this.prisma.dockingEmail.update({
      where: { id },
      data: {
        status: 'PENDING',
        subject,
        content,
        errorMsg: null,
      },
    });

    try {
      // 使用 EmailService 发送邮件
      const info = await this.emailService.sendGenericEmail({
        to: recipients,
        subject,
        html: content,
        cc: ccList.length > 0 ? ccList : undefined,
      });

      // 更新邮件状态为已发送
      await this.prisma.dockingEmail.update({
        where: { id },
        data: {
          status: 'SENT',
          sentAt: new Date(),
          errorMsg: null,
        },
      });

      await this.logOperation(
        adminId,
        '邮件通知管理',
        '重发失败邮件',
        id,
        `收件人: ${Array.isArray(recipients) ? recipients.join(', ') : recipients}`,
      );

      return { message: '邮件重发成功', id, messageId: info.messageId };
    } catch (error) {
      // 更新邮件状态为失败
      const errorMessage = error instanceof Error ? error.message : String(error);
      await this.prisma.dockingEmail.update({
        where: { id },
        data: {
          status: 'FAILED',
          errorMsg: errorMessage,
        },
      });

      throw error;
    }
  }

  /**
   * 获取认领通知邮件模板配置
   */
  async getClaimNotificationTemplate() {
    // 使用字符串字面量，因为数据库层面仍支持 CLAIM_NOTIFICATION
    const template = await this.prisma.emailTemplate.findFirst({
      where: {
        type: 'CLAIM_NOTIFICATION' as any,
        isDefault: true,
      },
    });

    if (!template) {
      throw new NotFoundException('认领通知邮件模板不存在，请先在模板管理中创建');
    }

    return {
      subject: template.subject,
      content: template.content,
    };
  }

  /**
   * 更新认领通知邮件模板配置
   */
  async updateClaimNotificationTemplate(dto: UpdateClaimNotificationTemplateDto, adminId: string) {
    // 查找或创建认领通知模板
    // 使用字符串字面量，因为数据库层面仍支持 CLAIM_NOTIFICATION
    const templateType = 'CLAIM_NOTIFICATION' as any;
    let template = await this.prisma.emailTemplate.findFirst({
      where: { type: templateType },
    });

    if (template) {
      template = await this.prisma.emailTemplate.update({
        where: { id: template.id },
        data: {
          subject: dto.subject,
          content: dto.content,
          updatedBy: adminId,
        },
      });
    } else {
      template = await this.prisma.emailTemplate.create({
        data: {
          name: '认领通知邮件模板',
          type: templateType,
          subject: dto.subject,
          content: dto.content,
          isDefault: true,
          createdBy: adminId,
          updatedBy: adminId,
        },
      });
    }

    await this.logOperation(
      adminId,
      '邮件通知管理',
      '更新认领通知邮件模板',
      template.id,
      '模板已更新',
    );

    return {
      message: '认领通知邮件模板已更新',
      template: {
        id: template.id,
        subject: template.subject,
        content: template.content,
      },
    };
  }

  // ==================== 邮件模板管理 ====================

  /**
   * 获取邮件模板列表
   */
  async getEmailTemplateList(query: QueryEmailTemplateDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const where: Prisma.EmailTemplateWhereInput = {};

    if (query.type) {
      where.type = query.type as any;
    }

    if (query.keyword) {
      where.name = { contains: query.keyword };
    }

    const [templates, total] = await Promise.all([
      this.prisma.emailTemplate.findMany({
        where,
        skip,
        take: limit,
        orderBy: [
          { isDefault: 'desc' },
          { createdAt: 'desc' },
        ],
      }),
      this.prisma.emailTemplate.count({ where }),
    ]);

    return {
      data: templates,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 获取邮件模板详情
   */
  async getEmailTemplate(id: string) {
    const template = await this.prisma.emailTemplate.findUnique({
      where: { id },
    });

    if (!template) {
      throw new NotFoundException('模板不存在');
    }

    return template;
  }

  /**
   * 创建邮件模板
   */
  async createEmailTemplate(dto: CreateEmailTemplateDto, adminId: string) {
    // 如果设置为默认模板，需要先取消其他同类型模板的默认状态
    if (dto.isDefault) {
      await this.prisma.emailTemplate.updateMany({
        where: {
          type: dto.type as any,
          isDefault: true,
        },
        data: {
          isDefault: false,
        },
      });
    }

    const template = await this.prisma.emailTemplate.create({
      data: {
        name: dto.name,
        type: dto.type as any,
        subject: dto.subject,
        content: dto.content,
        jsonContent: dto.jsonContent,
        description: dto.description,
        variables: dto.variables,
        isDefault: dto.isDefault || false,
        createdBy: adminId,
        updatedBy: adminId,
      },
    });

    await this.logOperation(
      adminId,
      '邮件模板管理',
      '创建邮件模板',
      template.id,
      `模板名称: ${dto.name}`,
    );

    return template;
  }

  /**
   * 更新邮件模板
   */
  async updateEmailTemplate(id: string, dto: UpdateEmailTemplateDto, adminId: string) {
    const existing = await this.prisma.emailTemplate.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('模板不存在');
    }

    // 如果设置为默认模板，需要先取消其他同类型模板的默认状态
    if (dto.isDefault) {
      const templateType = dto.type || existing.type;
      await this.prisma.emailTemplate.updateMany({
        where: {
          type: templateType as any,
          isDefault: true,
          id: { not: id },
        },
        data: {
          isDefault: false,
        },
      });
    }

    const template = await this.prisma.emailTemplate.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.type && { type: dto.type as any }),
        ...(dto.subject && { subject: dto.subject }),
        ...(dto.content && { content: dto.content }),
        ...(dto.jsonContent !== undefined && { jsonContent: dto.jsonContent }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.variables !== undefined && { variables: dto.variables }),
        ...(dto.isDefault !== undefined && { isDefault: dto.isDefault }),
        updatedBy: adminId,
      },
    });

    await this.logOperation(
      adminId,
      '邮件模板管理',
      '更新邮件模板',
      template.id,
      `模板名称: ${template.name}`,
    );

    return template;
  }

  /**
   * 删除邮件模板
   */
  async deleteEmailTemplate(id: string, adminId: string) {
    const template = await this.prisma.emailTemplate.findUnique({
      where: { id },
    });

    if (!template) {
      throw new NotFoundException('模板不存在');
    }

    // 不能删除默认模板
    if (template.isDefault) {
      throw new BadRequestException('不能删除默认模板，请先设置其他模板为默认模板');
    }

    await this.prisma.emailTemplate.delete({
      where: { id },
    });

    await this.logOperation(
      adminId,
      '邮件模板管理',
      '删除邮件模板',
      id,
      `模板名称: ${template.name}`,
    );

    return { message: '模板删除成功' };
  }

  /**
   * 设置默认模板
   */
  async setDefaultEmailTemplate(id: string, adminId: string) {
    const template = await this.prisma.emailTemplate.findUnique({
      where: { id },
    });

    if (!template) {
      throw new NotFoundException('模板不存在');
    }

    // 取消同类型其他模板的默认状态
    await this.prisma.emailTemplate.updateMany({
      where: {
        type: template.type,
        isDefault: true,
        id: { not: id },
      },
      data: {
        isDefault: false,
      },
    });

    // 设置当前模板为默认
    const updated = await this.prisma.emailTemplate.update({
      where: { id },
      data: {
        isDefault: true,
        updatedBy: adminId,
      },
    });

    await this.logOperation(
      adminId,
      '邮件模板管理',
      '设置默认模板',
      id,
      `模板名称: ${template.name}`,
    );

    return updated;
  }

  /**
   * 获取默认模板（按类型）
   */
  async getDefaultEmailTemplate(type: EmailTemplateType) {
    const template = await this.prisma.emailTemplate.findFirst({
      where: {
        type: type as any,
        isDefault: true,
      },
    });

    return template;
  }

  /**
   * 初始化默认模板（项目需求推送模板）
   */
  async initializeDefaultTemplates() {
    // 1. 检查项目需求推送模板是否存在
    const misTypedTemplate = await this.prisma.emailTemplate.findFirst({
      where: {
        name: '项目需求推送模板',
        type: { not: 'PROJECT_DEMAND' as any },
      },
    });

    if (misTypedTemplate) {
      // 修复模板类型
      await this.prisma.emailTemplate.update({
        where: { id: misTypedTemplate.id },
        data: {
          type: 'PROJECT_DEMAND' as any,
          isDefault: true,
        },
      });
    }

    const projectDemandTemplate = await this.prisma.emailTemplate.findFirst({
      where: {
        type: 'PROJECT_DEMAND' as any,
        isDefault: true,
      },
    });

    if (!projectDemandTemplate) {
      // 创建默认的项目需求推送模板
      const demandTemplateContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, "Microsoft YaHei", sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #1890ff; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 5px 5px; }
    .section { margin-bottom: 25px; }
    .section-title { font-size: 18px; font-weight: bold; color: #1890ff; margin-bottom: 10px; border-bottom: 2px solid #1890ff; padding-bottom: 5px; }
    .info-row { margin: 8px 0; }
    .info-label { font-weight: bold; color: #666; display: inline-block; width: 120px; }
    .info-value { color: #333; }
    .highlight { background: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; margin: 15px 0; }
    .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #999; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>申办方项目需求推送</h1>
    </div>
    <div class="content">
      <p>尊敬的 <strong>{{institutionName}}</strong>：</p>
      
      <p>您好！平台审核通过后，现向您推送以下申办方项目需求信息，请查收。</p>

      <div class="section">
        <div class="section-title">项目基本信息</div>
        <div class="info-row">
          <span class="info-label">项目名称：</span>
          <span class="info-value"><strong>{{projectTitle}}</strong></span>
        </div>
        <div class="info-row">
          <span class="info-label">项目简介：</span>
          <span class="info-value">{{projectIntroduction}}</span>
        </div>
        <div class="info-row">
          <span class="info-label">适应症：</span>
          <span class="info-value">{{indications}}</span>
        </div>
        <div class="info-row">
          <span class="info-label">项目进度：</span>
          <span class="info-value">{{progress}}</span>
        </div>
        <div class="info-row">
          <span class="info-label">试验类别：</span>
          <span class="info-value">{{trialCategory}}</span>
        </div>
        <div class="info-row">
          <span class="info-label">中心数量：</span>
          <span class="info-value">{{centerCount}} 个</span>
        </div>
      </div>

      <div class="section">
        <div class="section-title">药物信息</div>
        <div class="info-row">
          <span class="info-label">药物名称：</span>
          <span class="info-value">{{drugName}}</span>
        </div>
        <div class="info-row">
          <span class="info-label">药物类型：</span>
          <span class="info-value">{{drugType}}</span>
        </div>
      </div>

      <div class="section">
        <div class="section-title">企业联系方式</div>
        <div class="info-row">
          <span class="info-label">企业名称：</span>
          <span class="info-value"><strong>{{companyName}}</strong></span>
        </div>
        <div class="info-row">
          <span class="info-label">联系人：</span>
          <span class="info-value">{{companyContact}}</span>
        </div>
        <div class="info-row">
          <span class="info-label">职务：</span>
          <span class="info-value">{{companyPosition}}</span>
        </div>
        <div class="info-row">
          <span class="info-label">联系电话：</span>
          <span class="info-value">{{companyPhone}}</span>
        </div>
        <div class="info-row">
          <span class="info-label">邮箱：</span>
          <span class="info-value">{{companyEmail}}</span>
        </div>
      </div>

      <div class="highlight">
        <strong>温馨提示：</strong>如有合作意向，请直接联系申办方，或通过平台进行对接。
      </div>

      <div class="footer">
        <p>此邮件由临床试验平台系统自动发送，请勿直接回复。</p>
        <p>如有疑问，请联系平台客服。</p>
      </div>
    </div>
  </div>
</body>
</html>
      `.trim();

      await this.prisma.emailTemplate.create({
        data: {
          name: '项目需求推送模板',
          type: 'PROJECT_DEMAND' as any,
          subject: '项目需求推送：{{projectTitle}}',
          content: demandTemplateContent,
          description: '申办方向医疗机构推送项目需求的邮件模板',
          isDefault: true,
          variables: JSON.stringify([
            { name: 'institutionName', description: '机构名称' },
            { name: 'projectTitle', description: '项目标题' },
            { name: 'projectIntroduction', description: '项目简介' },
            { name: 'indications', description: '适应症' },
            { name: 'progress', description: '项目进度' },
            { name: 'trialCategory', description: '试验类别' },
            { name: 'centerCount', description: '中心数量' },
            { name: 'drugName', description: '药物名称' },
            { name: 'drugType', description: '药物类型' },
            { name: 'companyName', description: '企业名称' },
            { name: 'companyContact', description: '企业联系人' },
            { name: 'companyPosition', description: '联系人职务' },
            { name: 'companyPhone', description: '联系电话' },
            { name: 'companyEmail', description: '企业邮箱' },
            { name: 'claimUrl', description: '认领链接' },
          ]),
        },
      });
    }
  }

  // ==================== 系统管理 ====================

  /**
   * 获取管理员列表
   */
  async getAdminUserList(query: QueryAdminUserDto) {
    const { page = 1, limit = 10, keyword, role, status } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.AdminUserWhereInput = {};

    if (keyword) {
      where.OR = [
        { name: { contains: keyword } },
        { username: { contains: keyword } },
        { email: { contains: keyword } },
      ];
    }

    if (role) {
      where.role = { equals: role as AdminRole };
    }

    if (status) {
      where.status = { equals: status as AdminStatus };
    }

    const [admins, total] = await Promise.all([
      this.prisma.adminUser.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          username: true,
          email: true,
          name: true,
          avatar: true,
          role: true,
          status: true,
          permissions: true,
          lastLoginAt: true,
          lastLoginIp: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.adminUser.count({ where }),
    ]);

    return {
      data: admins,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 创建管理员
   */
  async createAdminUser(dto: CreateAdminUserDto, adminId: string) {
    const existing = await this.prisma.adminUser.findUnique({
      where: { username: dto.username },
    });

    if (existing) {
      throw new BadRequestException('该账号已被使用');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const admin = await this.prisma.adminUser.create({
      data: {
        username: dto.username,
        email: dto.email,
        password: hashedPassword,
        name: dto.name,
        role: (dto.role as AdminRole) || 'OPERATOR',
        permissions: dto.permissions
          ? Array.isArray(dto.permissions)
            ? dto.permissions.join(',')
            : dto.permissions
          : '',
      },
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        role: true,
        permissions: true,
        createdAt: true,
      },
    });

    // 获取角色中文名称
    const roleName = this.getAdminRoleName(admin.role);

    await this.logOperation(
      adminId,
      '系统管理',
      `创建${roleName}`,
      admin.id,
      `账号: ${dto.username}, 角色: ${roleName}`,
    );

    return admin;
  }

  /**
   * 更新管理员
   */
  async updateAdminUser(id: string, dto: UpdateAdminUserDto, adminId: string) {
    const admin = await this.prisma.adminUser.findUnique({ where: { id } });
    if (!admin) {
      throw new NotFoundException('管理员不存在');
    }

    // 如果更新用户名，检查是否已存在
    if (dto.username && dto.username !== admin.username) {
      const existing = await this.prisma.adminUser.findUnique({
        where: { username: dto.username },
      });
      if (existing && existing.id !== id) {
        throw new BadRequestException('该账号已被使用');
      }
    }

    const data: Prisma.AdminUserUpdateInput = {
      username: dto.username,
      name: dto.name,
      email: dto.email,
      role: dto.role as AdminRole,
      status: dto.status as AdminStatus,
    };

    if (dto.password) {
      data.password = await bcrypt.hash(dto.password, 10);
    }

    if (dto.permissions) {
      data.permissions = Array.isArray(dto.permissions)
        ? dto.permissions.join(',')
        : dto.permissions;
    }

    const updatedAdmin = await this.prisma.adminUser.update({
      where: { id },
      data,
    });

    // 获取角色中文名称
    const roleName = this.getAdminRoleName(updatedAdmin.role);
    const detailParts: string[] = [];
    if (dto.username && dto.username !== admin.username) {
      detailParts.push(`账号: ${dto.username}`);
    }
    if (dto.role && dto.role !== admin.role) {
      const oldRoleName = this.getAdminRoleName(admin.role);
      detailParts.push(`角色: ${oldRoleName} → ${roleName}`);
    } else {
      detailParts.push(`角色: ${roleName}`);
    }
    if (dto.status && dto.status !== admin.status) {
      detailParts.push(`状态: ${admin.status} → ${dto.status}`);
    }

    await this.logOperation(
      adminId,
      '系统管理',
      `更新${roleName}`,
      id,
      detailParts.length > 0 ? detailParts.join(', ') : `账号: ${updatedAdmin.username || updatedAdmin.name}`,
    );

    return { message: '更新成功' };
  }

  /**
   * 删除管理员
   */
  async deleteAdminUser(id: string, adminId: string) {
    if (id === adminId) {
      throw new BadRequestException('不能删除自己');
    }

    const admin = await this.prisma.adminUser.findUnique({ where: { id } });
    if (!admin) {
      throw new NotFoundException('管理员不存在');
    }

    // 查询所有管理员用户的总数
    const totalAdminCount = await this.prisma.adminUser.count();

    // 如果只剩一个管理员用户，且这个用户就是要删除的用户，则不允许删除
    if (totalAdminCount === 1) {
      throw new BadRequestException('系统中至少需要保留一个管理员账号，无法删除最后一个管理员');
    }

    await this.prisma.adminUser.delete({ where: { id } });

    // 获取角色中文名称
    const roleName = this.getAdminRoleName(admin.role);

    await this.logOperation(
      adminId,
      '系统管理',
      `删除${roleName}`,
      id,
      `账号: ${admin.username || admin.name}, 角色: ${roleName}`,
    );

    return { message: '删除成功' };
  }

  /**
   * 获取操作日志列表（管理员操作日志）
   */
  async getOperationLogList(query: QueryOperationLogDto) {
    const {
      page = 1,
      limit = 10,
      adminId,
      module,
      action,
      startDate,
      endDate,
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.AdminOperationLogWhereInput = {};

    if (adminId) {
      where.adminId = adminId;
    }

    if (module) {
      where.module = module;
    }

    if (action) {
      where.action = { contains: action };
    }

    if (startDate || endDate) {
      where.createdAt = {
        ...(startDate ? { gte: new Date(startDate) } : {}),
        ...(endDate ? { lte: new Date(endDate) } : {}),
      };
    }

    const [logs, total] = await Promise.all([
      this.prisma.adminOperationLog.findMany({
        where,
        skip,
        take: limit,
        include: {
          admin: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.adminOperationLog.count({ where }),
    ]);

    return {
      data: logs,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 获取 API 操作日志列表
   */
  async getApiOperationLogList(query: QueryApiOperationLogDto) {
    const {
      page = 1,
      limit = 10,
      userId,
      method,
      path,
      ip,
      statusCode,
      startDate,
      endDate,
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.OperationLogWhereInput = {};

    if (userId) {
      where.userId = userId;
    }

    if (method) {
      where.method = method;
    }

    if (path) {
      where.path = { contains: path };
    }

    if (ip) {
      where.ip = { contains: ip };
    }

    if (statusCode) {
      where.statusCode = statusCode;
    }

    if (startDate || endDate) {
      where.requestTime = {
        ...(startDate ? { gte: new Date(startDate) } : {}),
        ...(endDate ? { lte: new Date(endDate) } : {}),
      };
    }

    const [logs, total] = await Promise.all([
      this.prisma.operationLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { requestTime: 'desc' },
      }),
      this.prisma.operationLog.count({ where }),
    ]);

    // 获取所有用户ID并查询用户信息（包括普通用户和管理员）
    const userIds = logs
      .map((log) => log.userId)
      .filter((id): id is string => id !== null && id !== undefined);

    let userMap = new Map<string, { id: string; email: string; name: string }>();
    if (userIds.length > 0) {
      // 查询普通用户
      const users = await this.prisma.user.findMany({
        where: {
          id: { in: userIds },
        },
        select: {
          id: true,
          email: true,
          name: true,
        },
      });
      users.forEach((user) => {
        userMap.set(user.id, user);
      });

      // 查询管理员用户
      const foundUserIds = new Set(users.map((u) => u.id));
      const adminUserIds = userIds.filter((id) => !foundUserIds.has(id));

      if (adminUserIds.length > 0) {
        const admins = await this.prisma.adminUser.findMany({
          where: {
            id: { in: adminUserIds },
          },
          select: {
            id: true,
            email: true,
            name: true,
          },
        });
        admins.forEach((admin) => {
          userMap.set(admin.id, {
            id: admin.id,
            email: admin.email || '',
            name: admin.name,
          });
        });
      }
    }

    // 合并用户信息到日志中
    const logsWithUser = logs.map((log) => {
      const user = log.userId ? userMap.get(log.userId) : null;
      return {
        ...log,
        user: user || null,
      };
    });

    return {
      data: logsWithUser,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 获取 API 操作日志详情
   */
  async getApiOperationLogDetail(id: string) {
    const log = await this.prisma.operationLog.findUnique({
      where: { id },
    });

    if (!log) {
      throw new NotFoundException('日志不存在');
    }

    // 查询用户信息
    let user: { id: string; email: string; name: string } | null = null;
    if (log.userId) {
      // 先查询普通用户
      const normalUser = await this.prisma.user.findUnique({
        where: { id: log.userId },
        select: {
          id: true,
          email: true,
          name: true,
        },
      });

      if (normalUser) {
        user = normalUser;
      } else {
        // 查询管理员用户
        const adminUser = await this.prisma.adminUser.findUnique({
          where: { id: log.userId },
          select: {
            id: true,
            email: true,
            name: true,
          },
        });
        if (adminUser) {
          user = {
            id: adminUser.id,
            email: adminUser.email || '',
            name: adminUser.name,
          };
        }
      }
    }

    return {
      ...log,
      user: user || null,
    };
  }

  /**
   * 获取安全日志列表
   */
  async getSecurityLogList(query: QuerySecurityLogDto) {
    const {
      page = 1,
      limit = 10,
      eventType,
      severity,
      userId,
      ip,
      handled,
      startDate,
      endDate,
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.SecurityLogWhereInput = {};

    if (eventType) {
      where.eventType = eventType;
    }

    if (severity) {
      where.severity = severity;
    }

    if (userId) {
      where.userId = userId;
    }

    if (ip) {
      where.ip = { contains: ip };
    }

    if (handled !== undefined) {
      where.handled = handled;
    }

    if (startDate || endDate) {
      where.createdAt = {
        ...(startDate ? { gte: new Date(startDate) } : {}),
        ...(endDate ? { lte: new Date(endDate) } : {}),
      };
    }

    const [logs, total] = await Promise.all([
      this.prisma.securityLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.securityLog.count({ where }),
    ]);

    // 获取所有用户ID并查询用户信息（包括普通用户和管理员）
    const userIds = logs
      .map((log) => log.userId)
      .filter((id): id is string => id !== null && id !== undefined);

    // 调试日志
    console.log(`[SecurityLog] Total logs: ${logs.length}, Logs with userId: ${userIds.length}`);

    let userMap = new Map<string, { id: string; email: string; name: string }>();
    if (userIds.length > 0) {
      // 查询普通用户
      const users = await this.prisma.user.findMany({
        where: {
          id: { in: userIds },
        },
        select: {
          id: true,
          email: true,
          name: true,
        },
      });
      users.forEach((user) => {
        userMap.set(user.id, user);
      });

      // 查询管理员用户（如果普通用户查询没有找到）
      const foundUserIds = new Set(users.map((u) => u.id));
      const adminUserIds = userIds.filter((id) => !foundUserIds.has(id));

      if (adminUserIds.length > 0) {
        const admins = await this.prisma.adminUser.findMany({
          where: {
            id: { in: adminUserIds },
          },
          select: {
            id: true,
            email: true,
            name: true,
          },
        });
        admins.forEach((admin) => {
          userMap.set(admin.id, {
            id: admin.id,
            email: admin.email || '',
            name: admin.name,
          });
        });
      }
    }

    // 合并用户信息到日志中
    const logsWithUser = logs.map((log) => {
      const user = log.userId ? userMap.get(log.userId) : null;
      // 调试：如果 userId 存在但 user 为 null，说明查询失败
      if (log.userId && !user) {
        console.warn(`[SecurityLog] User not found for userId: ${log.userId}, total userIds: ${userIds.length}, userMap size: ${userMap.size}`);
      }
      return {
        ...log,
        user: user || null,
      };
    });

    return {
      data: logsWithUser,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 获取安全日志详情
   */
  async getSecurityLogDetail(id: string) {
    const log = await this.prisma.securityLog.findUnique({
      where: { id },
    });

    if (!log) {
      throw new NotFoundException('日志不存在');
    }

    // 查询用户信息
    let user: { id: string; email: string; name: string } | null = null;
    if (log.userId) {
      // 先查询普通用户
      const normalUser = await this.prisma.user.findUnique({
        where: { id: log.userId },
        select: {
          id: true,
          email: true,
          name: true,
        },
      });

      if (normalUser) {
        user = normalUser;
      } else {
        // 查询管理员用户
        const adminUser = await this.prisma.adminUser.findUnique({
          where: { id: log.userId },
          select: {
            id: true,
            email: true,
            name: true,
          },
        });
        if (adminUser) {
          user = {
            id: adminUser.id,
            email: adminUser.email || '',
            name: adminUser.name,
          };
        }
      }
    }

    return {
      ...log,
      user: user || null,
    };
  }

  // ==================== 统计数据 ====================

  /**
   * 获取数据大屏统计
   */
  async getDashboardStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalUsers,
      todayNewUsers,
      activeUsers,
      totalPosts,
      totalNews,
      totalQuestions,
      totalInstitutions,
      todayPosts,
      todayNews,
      pendingAuditUsers,
      postsData,
      newsData,
      pendingAuditProjects,
      totalMessages,
      newMessages,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { createdAt: { gte: today } } }),
      this.prisma.user.count({ where: { status: 'ACTIVE' } }),
      this.prisma.post.count(),
      this.prisma.news.count(),
      this.prisma.question.count(),
      this.prisma.institution.count(),
      this.prisma.post.count({ where: { createdAt: { gte: today } } }),
      this.prisma.news.count({ where: { createdAt: { gte: today } } }),
      // 统计待审核会员：查询 User 表中 status 为 BANNED 的记录，
      this.prisma.user.count({ where: { status: 'BANNED' } }),
      // 先获取基础数据，后续通过 ContentAudit 表判断
      this.prisma.post.findMany({
        where: { category: { not: 'QA' } }, 
        select: { id: true, isPublished: true },
      }),
      this.prisma.news.findMany({
        select: { id: true, isPublished: true },
      }),
      this.prisma.project.count({ where: { isActive: false } }),
      this.prisma.contactMessage.count(),
      this.prisma.contactMessage.count({ where: { status: 'NEW' } }),
    ]);

    // 统计待审核帖子：通过 ContentAudit 表查询，
    const posts = postsData as Array<{ id: string; isPublished: boolean }>;
    const postIds = posts.map((p) => p.id);
    let pendingAuditPosts = 0;

    if (postIds.length > 0) {
      // 获取所有帖子的审核状态
      const postAudits = await this.prisma.contentAudit.findMany({
        where: {
          contentType: 'POST',
          contentId: { in: postIds },
        },
        orderBy: { createdAt: 'desc' },
      });

      // 创建映射：每个帖子的最新审核状态
      const postAuditMap = new Map<string, string>();
      postAudits.forEach((audit) => {
        if (!postAuditMap.has(audit.contentId)) {
          postAuditMap.set(audit.contentId, audit.status);
        }
      });

      // 统计待审核帖子：只统计 PENDING 状态，
      posts.forEach((post) => {
        const auditStatus = postAuditMap.get(post.id);
        if (!auditStatus) {
          // 没有审核记录，根据 isPublished 判断
          if (!post.isPublished) {
            pendingAuditPosts++;
          }
        } else if (auditStatus === 'PENDING') {
          // 有审核记录且状态是 PENDING（不包括 REJECTED）
          pendingAuditPosts++;
        }
      });
    }

    // 统计待审核新闻：通过 ContentAudit 表查询，
    const news = newsData as Array<{ id: string; isPublished: boolean }>;
    const newsIds = news.map((n) => n.id);
    let pendingAuditNews = 0;

    if (newsIds.length > 0) {
      // 获取所有新闻的审核状态
      const newsAudits = await this.prisma.contentAudit.findMany({
        where: {
          contentType: 'NEWS',
          contentId: { in: newsIds },
        },
        orderBy: { createdAt: 'desc' },
      });

      // 创建映射：每个新闻的最新审核状态
      const newsAuditMap = new Map<string, string>();
      newsAudits.forEach((audit) => {
        if (!newsAuditMap.has(audit.contentId)) {
          newsAuditMap.set(audit.contentId, audit.status);
        }
      });

      // 统计待审核新闻：只统计 PENDING 状态，与列表查询逻辑保持一致
      news.forEach((item) => {
        const auditStatus = newsAuditMap.get(item.id);
        if (!auditStatus) {
          // 没有审核记录，根据 isPublished 判断
          if (!item.isPublished) {
            pendingAuditNews++;
          }
        } else if (auditStatus === 'PENDING') {
          // 有审核记录且状态是 PENDING（不包括 REJECTED）
          pendingAuditNews++;
        }
      });
    }

    // 统计待审核问答：通过 ContentAudit 表查询
    // 先获取所有问题的 ID
    const questions = await this.prisma.question.findMany({ select: { id: true } });
    const questionIds = questions.map((q) => q.id);
    let pendingAuditQuestions = 0;

    if (questionIds.length > 0) {
      // 获取每个问题的最新审核记录
      const audits = await this.prisma.contentAudit.findMany({
        where: {
          contentType: 'QUESTION',
          contentId: { in: questionIds },
        },
        orderBy: { createdAt: 'desc' },
      });

      // 创建映射：每个问题的最新审核状态
      const latestAuditMap = new Map<string, string>();
      audits.forEach((audit) => {
        if (!latestAuditMap.has(audit.contentId)) {
          latestAuditMap.set(audit.contentId, audit.status);
        }
      });

      // 统计待审核问题：只统计 PENDING 状态，与列表查询逻辑保持一致
      questionIds.forEach((id) => {
        const status = latestAuditMap.get(id);
        if (!status || status === 'PENDING') {
          // 没有审核记录或状态是 PENDING（不包括 REJECTED）
          pendingAuditQuestions++;
        }
      });
    }

    // 最近7天用户注册趋势
    const last7Days: { date: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      const count = await this.prisma.user.count({
        where: {
          createdAt: {
            gte: date,
            lt: nextDate,
          },
        },
      });

      last7Days.push({
        date: date.toISOString().split('T')[0],
        count,
      });
    }

    // 用户类型分布
    const [medicalInstitutionCount, enterpriseCount, croCount, smoCount, singleCount] =
      await Promise.all([
        this.prisma.user.count({
          where: { userType: UserType.MEDICAL_INSTITUTION },
        }),
        this.prisma.user.count({ where: { userType: UserType.ENTERPRISE } }),
        this.prisma.user.count({ where: { userType: UserType.CRO } }),
        this.prisma.user.count({ where: { userType: UserType.SMO } }),
        this.prisma.user.count({ where: { userType: UserType.SINGLE } }),
      ]);

    return {
      overview: {
        totalUsers,
        todayNewUsers,
        activeUsers,
        totalPosts,
        totalNews,
        totalQuestions,
        totalInstitutions,
        todayPosts,
        todayNews,
        totalMessages,
      },
      pending: {
        users: pendingAuditUsers,
        posts: pendingAuditPosts,
        news: pendingAuditNews,
        questions: pendingAuditQuestions,
        content: pendingAuditPosts + pendingAuditNews + pendingAuditQuestions, // 所有待审核内容总数
        projects: pendingAuditProjects,
        messages: newMessages,
        message: newMessages,
      },
      userTrend: last7Days,
      userTypeDistribution: {
        medicalInstitution: medicalInstitutionCount,
        enterprise: enterpriseCount,
        cro: croCount,
        smo: smoCount,
        single: singleCount,
      },
      totalMessages,
    };
  }

  /**
   * 获取内容统计
   */
  async getContentStats() {
    const postsByCategory = await this.prisma.post.groupBy({
      by: ['category'],
      _count: { id: true },
    });

    return {
      postsByCategory,
    };
  }

  // ==================== 菜单权限管理 ====================

  /**
   * 获取管理员的菜单树（含权限）
   */
  async getAdminMenus(adminId: string) {
    const admin = await this.prisma.adminUser.findUnique({
      where: { id: adminId },
    });

    if (!admin) {
      throw new NotFoundException('管理员不存在');
    }

    if (admin.role === AdminRole.SUPER_ADMIN) {
      const allMenus = await this.prisma.systemMenu.findMany({
        where: { isEnabled: true, isVisible: true },
        include: { permissions: true },
        orderBy: { sortOrder: 'asc' },
      });

      const buildTreeSuper = (
        parentId: string | null = null,
      ): AdminMenuNode[] => {
        return allMenus
          .filter((menu) => menu.parentId === parentId)
          .map((menu) => ({
            id: menu.id,
            name: menu.name,
            title: menu.title,
            path: menu.path,
            icon: menu.icon,
            type: menu.type,
            component: menu.component,
            permissions: menu.permissions.map((p) => ({
              id: p.id,
              code: p.code,
              name: p.name,
              type: p.type,
            })),
            children: buildTreeSuper(menu.id),
          }))
          .sort((a, b) => {
            const aMenu = allMenus.find((m) => m.id === a.id);
            const bMenu = allMenus.find((m) => m.id === b.id);
            return (aMenu?.sortOrder || 0) - (bMenu?.sortOrder || 0);
          });
      };

      return buildTreeSuper();
    }

    // 如果没有角色ID，尝试根据 role 自动绑定一次
    let roleId = admin.roleId;
    if (!roleId && admin.role) {
      const role = await this.prisma.systemRole.findFirst({
        where: { code: String(admin.role) },
      });
      if (role) {
        await this.prisma.adminUser.update({
          where: { id: admin.id },
          data: { roleId: role.id },
        });
        roleId = role.id;
      }
    }

    // 仍然没有角色ID，则返回空菜单
    if (!roleId) {
      return [];
    }

    // 获取角色的所有菜单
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

    const menus = roleMenus
      .map((rm) => rm.menu)
      .filter((menu) => menu.isEnabled && menu.isVisible);

    // 获取角色的权限
    const rolePermissions = await this.prisma.rolePermission.findMany({
      where: { roleId },
      select: {
        id: true,
        roleId: true,
        permissionId: true,
        createdAt: true,
        permission: {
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
    });

    const permissionIds = new Set(
      rolePermissions.map((rp) => rp.permission.id),
    );

    const buildTree = (parentId: string | null = null): AdminMenuNode[] => {
      return menus
        .filter((menu) => menu.parentId === parentId)
        .map((menu) => ({
          id: menu.id,
          name: menu.name,
          title: menu.title,
          path: menu.path,
          icon: menu.icon,
          type: menu.type,
          component: menu.component,
          permissions: menu.permissions
            .filter((p) => permissionIds.has(p.id))
            .map((p) => ({
              id: p.id,
              code: p.code,
              name: p.name,
              type: p.type,
            })),
          children: buildTree(menu.id),
        }))
        .sort((a, b) => {
          const aMenu = menus.find((m) => m.id === a.id);
          const bMenu = menus.find((m) => m.id === b.id);
          return (aMenu?.sortOrder || 0) - (bMenu?.sortOrder || 0);
        });
    };

    return buildTree();
  }

  /**
   * 获取管理员的所有权限代码列表
   */
  async getAdminPermissions(adminId: string) {
    const admin = await this.prisma.adminUser.findUnique({
      where: { id: adminId },
    });

    if (!admin) {
      throw new NotFoundException('管理员不存在');
    }

    let roleId = admin.roleId;
    if (!roleId && admin.role) {
      const role = await this.prisma.systemRole.findFirst({
        where: { code: String(admin.role) },
      });
      if (role) {
        await this.prisma.adminUser.update({
          where: { id: admin.id },
          data: { roleId: role.id },
        });
        roleId = role.id;
      }
    }

    if (!roleId) {
      return [];
    }

    // 获取角色的所有权限
    const rolePermissions = await this.prisma.rolePermission.findMany({
      where: { roleId },
      include: {
        permission: true,
      },
    });

    return rolePermissions.map((rp) => rp.permission.code);
  }

  // ==================== 辅助方法 ====================

  /**
   * 获取管理员角色中文名称
   */
  private getAdminRoleName(role: AdminRole): string {
    const roleMap: Record<AdminRole, string> = {
      [AdminRole.SUPER_ADMIN]: '超级管理员',
      [AdminRole.OPERATOR]: '运营管理员',
      [AdminRole.CONTENT_OPERATOR]: '内容运营',
      [AdminRole.ANALYST]: '数据分析员',
    };
    return roleMap[role] || role;
  }

  /**
   * 记录操作日志
   */
  private async logOperation(
    adminId: string,
    module: string,
    action: string,
    target?: string,
    detail?: string,
    ip?: string,
  ) {
    await this.prisma.adminOperationLog.create({
      data: {
        adminId,
        module,
        action,
        target,
        detail,
        ip,
        status: 'success',
      },
    });
  }

}
