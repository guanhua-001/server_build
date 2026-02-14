import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { CreateQuestionDto, CreateAnswerDto, QueryQuestionDto } from './dto';
import { Prisma, PrismaService } from '../prisma';
import { validateIdCardForSingleUser } from '../users/utils/idcard-validator';

@Injectable()
export class QuestionsService {
  constructor(private prisma: PrismaService) {}

  // 创建问题
  async create(authorId: string, createQuestionDto: CreateQuestionDto) {
    // 验证个人用户身份证
    await validateIdCardForSingleUser(this.prisma, authorId);
    
    const { tags, ...rest } = createQuestionDto;
    return this.prisma.question.create({
      data: {
        authorId,
        ...rest,
        tags: Array.isArray(tags) ? tags.join(',') : tags,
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

  // 获取问题列表
  async findAll(query: QueryQuestionDto) {
    const {
      page = 1,
      limit = 10,
      tag,
      authorId,
      keyword,
      isResolved,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * limit;

    const where: Prisma.QuestionWhereInput = {};

    if (tag) {
      where.tags = { contains: tag };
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

    if (isResolved !== undefined) {
      where.isResolved = isResolved;
    }

    const orderBy: Prisma.QuestionOrderByWithRelationInput = {};
    if (sortBy === 'viewCount') {
      orderBy.viewCount = sortOrder;
    } else if (sortBy === 'answerCount') {
      orderBy.answerCount = sortOrder;
    } else {
      orderBy.createdAt = sortOrder;
    }

    const [questions, total] = await Promise.all([
      this.prisma.question.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          authorId: true,
          title: true,
          content: true,
          tags: true,
          viewCount: true,
          answerCount: true,
          isResolved: true,
          createdAt: true,
          updatedAt: true,
          author: {
            select: {
              id: true,
              name: true,
              avatar: true,
            },
          },
        },
      }),
      this.prisma.question.count({ where }),
    ]);

    return {
      data: questions.map((q) => ({
        ...q,
        tags: q.tags ? q.tags.split(',') : [],
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // 获取问题详情
  async findOne(id: string) {
    const question = await this.prisma.question.findUnique({
      where: { id },
      select: {
        id: true,
        authorId: true,
        title: true,
        content: true,
        tags: true,
        viewCount: true,
        answerCount: true,
        isResolved: true,
        createdAt: true,
        updatedAt: true,
        author: {
          select: {
            id: true,
            name: true,
            avatar: true,
            bio: true,
          },
        },
        answers: {
          select: {
            id: true,
            questionId: true,
            authorId: true,
            content: true,
            likeCount: true,
            isAccepted: true,
            createdAt: true,
            updatedAt: true,
            author: {
              select: {
                id: true,
                name: true,
                avatar: true,
              },
            },
          },
          orderBy: [
            { isAccepted: 'desc' },
            { likeCount: 'desc' },
            { createdAt: 'desc' },
          ],
        },
      },
    });

    if (!question) {
      throw new NotFoundException('问题不存在');
    }

    // 增加浏览量
    await this.prisma.question.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });

    return {
      ...question,
      tags: question.tags ? question.tags.split(',') : [],
    };
  }

  // 更新问题
  async update(
    id: string,
    authorId: string,
    updateData: Partial<CreateQuestionDto>,
  ) {
    const question = await this.prisma.question.findUnique({ where: { id } });

    if (!question) {
      throw new NotFoundException('问题不存在');
    }

    if (question.authorId !== authorId) {
      throw new ForbiddenException('无权修改此问题');
    }

    const { tags, ...rest } = updateData;
    const data = {
      ...rest,
      tags: Array.isArray(tags) ? tags.join(',') : tags,
    };

    return this.prisma.question.update({
      where: { id },
      data,
    });
  }

  // 删除问题
  async remove(id: string, authorId: string) {
    const question = await this.prisma.question.findUnique({ where: { id } });

    if (!question) {
      throw new NotFoundException('问题不存在');
    }

    if (question.authorId !== authorId) {
      throw new ForbiddenException('无权删除此问题');
    }

    await this.prisma.question.delete({ where: { id } });
    return { message: '问题删除成功' };
  }

  // 添加回答
  async addAnswer(
    questionId: string,
    authorId: string,
    createAnswerDto: CreateAnswerDto,
  ) {
    // 验证个人用户身份证
    await validateIdCardForSingleUser(this.prisma, authorId);
    
    const question = await this.prisma.question.findUnique({
      where: { id: questionId },
    });

    if (!question) {
      throw new NotFoundException('问题不存在');
    }

    const answer = await this.prisma.answer.create({
      data: {
        questionId,
        authorId,
        ...createAnswerDto,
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

    // 更新问题回答数
    await this.prisma.question.update({
      where: { id: questionId },
      data: { answerCount: { increment: 1 } },
    });

    return answer;
  }

  // 采纳回答
  async acceptAnswer(questionId: string, answerId: string, authorId: string) {
    const question = await this.prisma.question.findUnique({
      where: { id: questionId },
    });

    if (!question) {
      throw new NotFoundException('问题不存在');
    }

    if (question.authorId !== authorId) {
      throw new ForbiddenException('只有提问者才能采纳回答');
    }

    // 取消之前采纳的回答
    await this.prisma.answer.updateMany({
      where: { questionId, isAccepted: true },
      data: { isAccepted: false },
    });

    // 采纳新回答
    await this.prisma.answer.update({
      where: { id: answerId },
      data: { isAccepted: true },
    });

    // 标记问题为已解决
    await this.prisma.question.update({
      where: { id: questionId },
      data: { isResolved: true },
    });

    return { message: '采纳成功' };
  }

  // 点赞回答
  async likeAnswer(answerId: string, userId: string) {
    // 验证个人用户身份证
    await validateIdCardForSingleUser(this.prisma, userId);
    
    const answer = await this.prisma.answer.findUnique({
      where: { id: answerId },
    });

    if (!answer) {
      throw new NotFoundException('回答不存在');
    }

    return this.prisma.answer.update({
      where: { id: answerId },
      data: { likeCount: { increment: 1 } },
    });
  }

  // 获取用户的问题列表
  async getMyQuestions(authorId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [questions, total] = await Promise.all([
      this.prisma.question.findMany({
        where: { authorId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              answers: true,
            },
          },
        },
      }),
      this.prisma.question.count({ where: { authorId } }),
    ]);

    // 获取每个问题的审核状态
    const questionIds = questions.map((q) => q.id);
    const audits = await this.prisma.contentAudit.findMany({
      where: {
        contentType: 'QUESTION',
        contentId: { in: questionIds },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 创建审核状态映射（每个问题取最新的审核记录）
    const auditMap = new Map<string, string>();
    audits.forEach((audit) => {
      if (!auditMap.has(audit.contentId)) {
        auditMap.set(audit.contentId, audit.status);
      }
    });

    // 为每个问题添加审核状态
    const questionsWithStatus = questions.map((question) => {
      const auditStatus = auditMap.get(question.id);
      // 如果没有审核记录，默认为待审核
      const status = auditStatus || 'PENDING';
      return {
        ...question,
        auditStatus: status,
      };
    });

    return {
      data: questionsWithStatus,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // 获取用户的回答列表
  async getMyAnswers(authorId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [answers, total] = await Promise.all([
      this.prisma.answer.findMany({
        where: { authorId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          question: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      }),
      this.prisma.answer.count({ where: { authorId } }),
    ]);

    return {
      data: answers,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // 获取热门标签
  async getPopularTags(limit = 10) {
    const questions = await this.prisma.question.findMany({
      select: { tags: true },
    });

    const tagCount: Record<string, number> = {};
    questions.forEach((q) => {
      if (q.tags) {
        const tags = q.tags.split(',');
        tags.forEach((tag) => {
          tagCount[tag] = (tagCount[tag] || 0) + 1;
        });
      }
    });

    return Object.entries(tagCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([name, count]) => ({ name, count }));
  }
}
