import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { Prisma } from '@prisma/client';
import { GlobalSearchDto } from './dto/global-search.dto';

export interface SearchResult {
  type: 'post' | 'news' | 'institution';
  id: string;
  title: string;
  author?: string;
  date: string;
  category?: string;
}

@Injectable()
export class SearchService {
  constructor(private prisma: PrismaService) {}

  /**
   * 全局搜索：帖子(post)、资讯(news)、机构(institution)
   */
  async globalSearch(dto: GlobalSearchDto): Promise<SearchResult[]> {
    const { keyword, limit = 10 } = dto;
    const results: SearchResult[] = [];

    if (!keyword || !keyword.trim()) {
      return results;
    }

    const searchKeyword = keyword.trim();
    const perTypeLimit = Math.ceil(limit / 3); // 每种类型平均分配

    // 并行搜索三种类型：帖子、资讯、机构
    const [posts, news, institutions] = await Promise.all([
      this.searchPosts(searchKeyword, perTypeLimit),
      this.searchNews(searchKeyword, perTypeLimit),
      this.searchInstitutions(searchKeyword, perTypeLimit),
    ]);

    // 合并结果
    results.push(...posts, ...news, ...institutions);

    // 按相关性排序（简单实现：按日期倒序）
    return results.sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateB - dateA;
    }).slice(0, limit);
  }

  /**
   * 搜索社区帖子（问题）
   */
  private async searchPosts(keyword: string, limit: number): Promise<SearchResult[]> {
    const where: Prisma.PostWhereInput = {
      isPublished: true,
      OR: [
        { title: { contains: keyword } },
        { content: { contains: keyword } },
      ],
    };

    const posts = await this.prisma.post.findMany({
      where,
      take: limit,
      orderBy: [{ isTop: 'desc' }, { createdAt: 'desc' }],
      include: {
        author: {
          select: {
            name: true,
          },
        },
      },
    });

    return posts.map((post) => ({
      type: 'post' as const,
      id: post.id,
      title: post.title,
      author: post.author?.name,
      date: post.createdAt.toISOString(),
      category: '问题',
    }));
  }

  /**
   * 搜索行业资讯
   */
  private async searchNews(keyword: string, limit: number): Promise<SearchResult[]> {
    const where: Prisma.NewsWhereInput = {
      isPublished: true,
      OR: [
        { title: { contains: keyword } },
        { summary: { contains: keyword } },
      ],
    };

    const newsList = await this.prisma.news.findMany({
      where,
      take: limit,
      orderBy: [{ isFeatured: 'desc' }, { publishedAt: 'desc' }],
    });

    return newsList.map((news) => ({
      type: 'news' as const,
      id: news.id,
      title: news.title,
      date: news.publishedAt.toISOString(),
      category: '资讯',
    }));
  }

  private async searchInstitutions(keyword: string, limit: number): Promise<SearchResult[]> {
    const where: Prisma.InstitutionWhereInput = {
      userId: { not: null },
      name: { not: '' },
      OR: [
        { name: { contains: keyword } },
        { englishName: { contains: keyword } },
        { address: { contains: keyword } },
        { description: { contains: keyword } },
        { tags: { contains: keyword } },
        { projectTypes: { contains: keyword } },
        { managementScope: { contains: keyword } },
        { region: { contains: keyword } },
        { city: { contains: keyword } },
      ],
    };

    const institutions = await this.prisma.institution.findMany({
      where,
      take: limit,
      orderBy: { projectCount: 'desc' },
    });

    return institutions.map((institution) => ({
      type: 'institution' as const,
      id: institution.id,
      title: institution.name,
      date: institution.updateDate?.toISOString() || new Date().toISOString(),
      category: '机构',
    }));
  }
}

