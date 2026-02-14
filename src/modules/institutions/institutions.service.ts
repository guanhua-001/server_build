import { Prisma, UserType, InstitutionType, InstitutionLevel } from '../prisma';
import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma';
import { RegionLevel } from '../prisma';
import type { InstitutionExtraJson } from './types';
import {
  CreateInstitutionDto,
  QueryInstitutionDto,
  UpdateInstitutionProfileDto,
} from './dto';

@Injectable()
export class InstitutionsService {
  constructor(private prisma: PrismaService) { }

  /**
   * 将关键字映射为可能的 InstitutionLevel 枚举值
   * 只对常见的级别搜索词（如"三甲"）启用级别匹配
   * "三甲"是常见搜索词，匹配所有三级甲等医院
   * "二甲"等不常见，只匹配名称中包含关键字的机构
   */
  private mapInstitutionLevel(keyword: string): InstitutionLevel[] {
    const keywordLower = keyword.toLowerCase().trim();
    const matchedLevels: InstitutionLevel[] = [];

    // 三级甲等相关 - "三甲"是常见搜索词，匹配所有三级甲等医院
    if (
      keywordLower.includes('三甲') ||
      keywordLower.includes('三级甲') ||
      keywordLower.includes('3a') ||
      keywordLower === '三级甲等'
    ) {
      matchedLevels.push(InstitutionLevel.LEVEL_3A);
    }

    // 三级乙等相关 - "三乙"也是常见搜索词
    if (
      keywordLower.includes('三乙') ||
      keywordLower.includes('三级乙') ||
      keywordLower.includes('3b') ||
      keywordLower === '三级乙等'
    ) {
      matchedLevels.push(InstitutionLevel.LEVEL_3B);
    }

    // 注意：二级甲等、二级乙等不启用级别匹配
    // 只通过文本字段匹配（名称中包含"二甲"等）

    // 其他
    if (keywordLower.includes('其他') || keywordLower.includes('其它')) {
      matchedLevels.push(InstitutionLevel.OTHER);
    }

    return matchedLevels;
  }

  /**
   * 将中文机构类型名称映射为 InstitutionType 枚举值
   */
  private mapInstitutionType(chineseName: string): InstitutionType | null {
    const mapping: Record<string, InstitutionType> = {
      '药物认定机构': InstitutionType.DRUG_CERTIFIED,
      '药物备案机构': InstitutionType.DRUG_FILED,
      '医疗器械备案机构': InstitutionType.DEVICE_FILED,
      'I期/BE临床试验病房&研究型病房': InstitutionType.PHASE1_BE,
      'I期BE临床试验病房&研究型病房': InstitutionType.PHASE1_BE,
      'I期/BE临床试验病房': InstitutionType.PHASE1_BE,
      'I期BE临床试验病房': InstitutionType.PHASE1_BE,
      '研究型病房': InstitutionType.PHASE1_BE,
      '干细胞备案': InstitutionType.STEM_CELL,
    };

    // 先尝试直接匹配
    if (mapping[chineseName]) {
      return mapping[chineseName];
    }

    // 尝试部分匹配（处理可能的变体）
    for (const [key, value] of Object.entries(mapping)) {
      if (chineseName.includes(key) || key.includes(chineseName)) {
        return value;
      }
    }

    // 如果已经是枚举值，直接返回
    if (Object.values(InstitutionType).includes(chineseName as InstitutionType)) {
      return chineseName as InstitutionType;
    }

    return null;
  }

  private parseTextArray(raw?: string | null): string[] {
    if (!raw) return [];
    const s = String(raw).trim();
    if (!s) return [];
    if (s.startsWith('[')) {
      try {
        const v = JSON.parse(s);
        if (Array.isArray(v)) return v.map((x) => String(x)).filter(Boolean);
      } catch {
        // ignore
      }
    }
    // 兼容历史逗号分隔
    if (s.includes(',')) {
      return s
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
    }
    return [s];
  }

  private stringifyTextArray(v?: unknown): string | undefined {
    if (v == null) return undefined;
    if (Array.isArray(v)) {
      return JSON.stringify(v.map((x) => String(x)).filter(Boolean));
    }
    if (typeof v === 'string') return v;
    return undefined;
  }

  private parseJsonArray(raw?: string | null): string[] {
    if (!raw) return [];
    const s = String(raw).trim();
    if (!s) return [];
    if (s.startsWith('[')) {
      try {
        const v = JSON.parse(s);
        if (Array.isArray(v)) return v.map((x) => String(x)).filter(Boolean);
      } catch {
        // ignore
      }
    }
    // 兼容单个字符串
    return [s];
  }

  private parseJsonValue(raw?: string | null): unknown {
    if (!raw) return null;
    const s = String(raw).trim();
    if (!s) return null;
    if (s.startsWith('{') || s.startsWith('[')) {
      try {
        return JSON.parse(s);
      } catch {
        return s;
      }
    }
    return s;
  }

  private stringifyJsonValue(v?: unknown): string | undefined {
    if (v == null) return undefined;
    // 如果已经是字符串，检查是否是有效的 JSON 字符串
    if (typeof v === 'string') {
      const trimmed = v.trim();
      if (!trimmed) return undefined;
      // 如果已经是 JSON 字符串（以 { 或 [ 开头），直接返回（避免双重 stringify）
      if ((trimmed.startsWith('{') || trimmed.startsWith('[')) && (trimmed.endsWith('}') || trimmed.endsWith(']'))) {
        try {
          // 验证是否是有效的 JSON
          JSON.parse(trimmed);
          return trimmed;
        } catch {
          // 如果不是有效的 JSON，当作普通字符串处理
          return trimmed;
        }
      }
      return trimmed;
    }
    // 如果是数组或对象，stringify
    try {
      return JSON.stringify(v);
    } catch {
      return undefined;
    }
  }

  private parseExtraTags(raw?: string | null): string[] {
    if (!raw) return [];
    const s = String(raw).trim();
    if (!s) return [];
    try {
      const v = JSON.parse(s) as InstitutionExtraJson;
      if (!v || typeof v !== 'object') return [];
      const tags = v.tags;
      if (!Array.isArray(tags)) return [];
      return tags.map((x) => String(x).trim()).filter(Boolean);
    } catch {
      return [];
    }
  }

  /**
   * 从 extra JSON 字段中解析 levelText
   */
  private parseExtraLevelText(raw?: string | null): string {
    if (!raw) return '';
    const s = String(raw).trim();
    if (!s) return '';
    try {
      const v = JSON.parse(s) as InstitutionExtraJson;
      if (!v || typeof v !== 'object') return '';
      const levelText = v.levelText;
      return typeof levelText === 'string' ? levelText.trim() : '';
    } catch {
      return '';
    }
  }

  /**
   * Website：医疗机构列表（来自 institutions 表）
   */
  /**
   * 记录搜索关键字（异步执行，不阻塞主流程）
   */
  private async recordSearchKeyword(keyword: string) {
    if (!keyword || !keyword.trim()) return;
    
    const trimmedKeyword = keyword.trim();
    // 限制关键字长度
    if (trimmedKeyword.length > 200) return;
    
    try {
      await this.prisma.institutionSearchKeyword.upsert({
        where: { keyword: trimmedKeyword },
        update: {
          count: { increment: 1 },
          updatedAt: new Date(),
        },
        create: {
          keyword: trimmedKeyword,
          count: 1,
        },
      });
    } catch (error) {
      // 记录失败不影响主流程，只记录错误日志
      console.error('[recordSearchKeyword] 记录搜索关键字失败:', error);
    }
  }

  /**
   * Website：获取推荐机构列表（首页推荐）
   */
  async getRecommended(limit = 12) {
    const institutions = await this.prisma.institution.findMany({
      where: {
        isPublished: true,
        recommendHome: true,
        name: { not: '' },
      },
      take: limit,
      orderBy: [
        { viewCount: 'desc' },
        { projectCount: 'desc' },
        { createdAt: 'desc' },
      ],
      select: {
        id: true,
        name: true,
        englishName: true,
        level: true,
        region: true,
        city: true,
        icon: true,
        logo: true,
        description: true,
        tags: true,
        projectTypes: true,
        workTime: true,
        address: true,
        projectCount: true,
        viewCount: true,
        extra: true,
      },
    });

    // 处理返回数据，从 extra.levelText 获取 level
    return institutions.map((inst) => {
      const levelFromExtra = this.parseExtraLevelText(inst.extra);
      const level = levelFromExtra || inst.level || '';
      return {
        ...inst,
        level,
      };
    });
  }

  async listMedicalInstitutions(query: QueryInstitutionDto) {
    const {
      page = 1,
      limit = 10,
      institutionName,
      keyword,
      regions,
      institutionTypes,
      trialCategories,
      trialScopes,
      trialPhases,
      trialStatuses,
      subjectTypes,
      bedCount,
      drugName,
      indication,
      applicant,
      investigator,
      sortBy = 'projectCount',
      sortOrder = 'desc',
    } = query;
    const skip = (page - 1) * limit;

    // 如果有搜索关键字，异步记录（不阻塞主流程）
    if (keyword) {
      this.recordSearchKeyword(keyword).catch((err) => {
        console.error('[listMedicalInstitutions] 记录搜索关键字失败:', err);
      });
    }

    const where: Prisma.InstitutionWhereInput = {
      userId: { not: null },
      name: { not: '' },
      logo: { not: '' },
      isPublished: true,
      NOT: [{ name: { startsWith: '医疗机构-' } }],
      user: {
        is: {
          userType: UserType.MEDICAL_INSTITUTION,
          status: 'ACTIVE',
        },
      },
    };

    const and: Prisma.InstitutionWhereInput[] = [];
    if (institutionName) {
      and.push({
        OR: [{ name: { contains: institutionName } }, { englishName: { contains: institutionName } }],
      });
    }
    if (keyword) {
      const keywordConditions: Prisma.InstitutionWhereInput[] = [
        { name: { contains: keyword } },
        { englishName: { contains: keyword } },
        { address: { contains: keyword } },
        { description: { contains: keyword } },
        // JSON 字符串字段：contains 用于模糊匹配（例如标签、开展项目、管理范畴）
        { tags: { contains: keyword } },
        { projectTypes: { contains: keyword } },
        { managementScope: { contains: keyword } },
        { region: { contains: keyword } },
        { city: { contains: keyword } },
        // 别名字段模糊匹配
        { aliases: { contains: keyword } },
      ];

      // 支持机构级别智能匹配：只有当关键字是明确的级别词汇时（如"三甲"、"二甲"），
      // 才添加级别匹配。这样搜索"三甲"可以匹配到所有三级甲等医院
      const matchedLevels = this.mapInstitutionLevel(keyword);
      if (matchedLevels.length > 0) {
        // 添加级别匹配：搜索"三甲"时，匹配所有三级甲等医院
        keywordConditions.push({ level: { in: matchedLevels } });
      }

      and.push({
        OR: keywordConditions,
      });
    }
    if (regions && regions.length) {
      // 兼容：regions 可能是 “福建省/福建” 等不同格式，这里统一用 contains 做匹配
      and.push({
        OR: regions
          .map((r) => String(r || '').trim())
          .filter(Boolean)
          .map((r) => ({ region: { contains: r } })),
      });
    }
    if (institutionTypes && institutionTypes.length) {
      // 将中文名称映射为枚举值，过滤掉无效值
      const mappedTypes = institutionTypes
        .map((type) => this.mapInstitutionType(String(type)))
        .filter((type): type is InstitutionType => type !== null);

      if (mappedTypes.length > 0) {
        and.push({ types: { some: { type: { in: mappedTypes } } } });
      }
    }

    // 试验分类筛选（存储在extra JSON字段中）
    if (trialCategories && trialCategories.length) {
      and.push({
        OR: trialCategories.map((category) => ({
          extra: { contains: category },
        })),
      });
    }

    // 试验范围筛选（存储在extra JSON字段中）
    if (trialScopes && trialScopes.length) {
      and.push({
        OR: trialScopes.map((scope) => ({
          extra: { contains: scope },
        })),
      });
    }

    // 试验分期筛选（存储在extra JSON字段中）
    if (trialPhases && trialPhases.length) {
      and.push({
        OR: trialPhases.map((phase) => ({
          extra: { contains: phase },
        })),
      });
    }

    // 试验状态筛选（存储在extra JSON字段中）
    if (trialStatuses && trialStatuses.length) {
      and.push({
        OR: trialStatuses.map((status) => ({
          extra: { contains: status },
        })),
      });
    }

    // 受试者类型筛选（存储在extra JSON字段中）
    if (subjectTypes && subjectTypes.length) {
      and.push({
        OR: subjectTypes.map((type) => ({
          extra: { contains: type },
        })),
      });
    }

    // 病房床位数筛选（存储在extra JSON字段中）
    if (bedCount) {
      and.push({
        extra: { contains: bedCount },
      });
    }

    // 药物名称筛选（存储在extra JSON字段中）
    if (drugName) {
      and.push({
        extra: { contains: drugName },
      });
    }

    // 适应症筛选（存储在extra JSON字段中）
    if (indication) {
      and.push({
        extra: { contains: indication },
      });
    }

    // 申请人筛选（存储在extra JSON字段中）
    if (applicant) {
      and.push({
        extra: { contains: applicant },
      });
    }

    // 主要研究者筛选（存储在extra JSON字段中）
    if (investigator) {
      and.push({
        extra: { contains: investigator },
      });
    }

    if (and.length) where.AND = and;

    const orderBy: Prisma.InstitutionOrderByWithRelationInput =
      sortBy === 'projectCount'
        ? { projectCount: sortOrder }
        : sortBy === 'viewCount'
          ? { viewCount: sortOrder }
          : sortBy === 'name'
            ? { name: sortOrder }
            : { updatedAt: sortOrder };

    const [institutions, total] = await Promise.all([
      this.prisma.institution.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          name: true,
          englishName: true,
          level: true,
          region: true,
          address: true,
          workTime: true,
          logo: true,
          tags: true,
          projectTypes: true,
          extra: true,
          projectCount: true,
          description: true,
          viewCount: true,
        },
      }),
      this.prisma.institution.count({ where }),
    ]);

    return {
      data: institutions.map((inst) => {
        const parsedTags = this.parseTextArray(inst.tags);
        const tags = parsedTags.length ? parsedTags : this.parseExtraTags(inst.extra);
        const projectTypes = this.parseTextArray((inst as any).projectTypes);
        // 优先从 extra.levelText 获取机构等级，
        const levelFromExtra = this.parseExtraLevelText(inst.extra);
        const level = levelFromExtra || inst.level || '';
        return {
          id: inst.id,
          name: inst.name,
          englishName: inst.englishName || undefined,
          level,
          region: inst.region || '',
          address: inst.address || '',
          workTime: (inst as any).workTime || '',
          // 前端列表卡片使用 icon 字段展示图片，这里直接用机构 logo
          icon: inst.logo || 'local_hospital',
          tags,
          projectTypes,
          projectCount: inst.projectCount ?? 0,
          description: inst.description || undefined,
          viewCount: inst.viewCount ?? 0,
        };
      }),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }


  /**
   * Website：获取/初始化当前医疗机构用户的“机构资料”
   */
  async getOrCreateInstitutionProfileByUserId(userId: string) {
    console.log('[getOrCreateInstitutionProfileByUserId] 开始处理:', { userId });
    
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, avatar: true, userType: true },
    });
    
    console.log('[getOrCreateInstitutionProfileByUserId] 用户查询结果:', { 
      hasUser: !!user, 
      userId: user?.id, 
      userType: user?.userType 
    });
    
    if (!user) {
      console.error('[getOrCreateInstitutionProfileByUserId] 用户不存在:', { userId });
      throw new NotFoundException('用户不存在');
    }
    if (user.userType !== UserType.MEDICAL_INSTITUTION) {
      console.error('[getOrCreateInstitutionProfileByUserId] 用户类型不匹配:', { 
        userId, 
        userType: user.userType,
        expected: UserType.MEDICAL_INSTITUTION
      });
      throw new BadRequestException('当前账号不是医疗机构用户');
    }

    // 仅使用显式关联：按 institutions.userId 定位/创建
    const existingByUserId = await (this.prisma.institution as any).findFirst({
      where: { userId },
      include: { contacts: true, departments: true, types: true },
    });
    
    console.log('[getOrCreateInstitutionProfileByUserId] 机构查询结果:', { 
      hasExisting: !!existingByUserId, 
      institutionId: existingByUserId?.id,
      institutionName: existingByUserId?.name
    });
    
    if (existingByUserId) {
      console.log('[getOrCreateInstitutionProfileByUserId] 返回已存在的机构');
      return existingByUserId;
    }

    // 机构名称应由"机构信息"页面填写，新注册的医疗机构名称为空
    const baseName = '';
    console.log('[getOrCreateInstitutionProfileByUserId] 创建新机构:', { baseName });

    try {
      const created = await (this.prisma.institution as any).create({
        data: {
          userId,
          name: baseName,
          region: '',
          logo: user.avatar || undefined,
          updateDate: new Date(),
        },
        include: { contacts: true, departments: true, types: true },
      });
      console.log('[getOrCreateInstitutionProfileByUserId] 机构创建成功:', { 
        id: created?.id, 
        name: created?.name 
      });
      return created;
    } catch (err: unknown) {
      console.error('[getOrCreateInstitutionProfileByUserId] 创建机构失败:', {
        error: err instanceof Error ? err.message : String(err),
        code: err instanceof Prisma.PrismaClientKnownRequestError ? err.code : undefined
      });
      
      // 如果遇到唯一性冲突，直接抛出错误
      // 机构名称允许为空，但数据库层面如果存在唯一性约束，需要管理员处理
      throw err;
    }
  }

  /**
   * Website：保存当前医疗机构用户的“机构资料”
   */
  async updateInstitutionProfileByUserId(
    userId: string,
    dto: UpdateInstitutionProfileDto,
  ) {
    const institution = await this.getOrCreateInstitutionProfileByUserId(userId);

    // 机构 Logo 必填
    const nextLogo = (dto as any)?.logo ?? (institution as any)?.logo;
    if (!nextLogo || (typeof nextLogo === 'string' && !nextLogo.trim())) {
      throw new BadRequestException('请先上传机构 Logo');
    }

    // 调试：检查 policyFiles 数据
    if (dto.policyFiles !== undefined) {
      console.log('[DEBUG] policyFiles input (raw):', dto.policyFiles);
      console.log('[DEBUG] policyFiles input (stringified):', JSON.stringify(dto.policyFiles));
      console.log('[DEBUG] policyFiles type:', typeof dto.policyFiles, Array.isArray(dto.policyFiles));
      if (Array.isArray(dto.policyFiles)) {
        console.log('[DEBUG] policyFiles length:', dto.policyFiles.length);
        dto.policyFiles.forEach((f: any, idx: number) => {
          console.log(`[DEBUG] policyFiles[${idx}]:`, f);
          console.log(`[DEBUG] policyFiles[${idx}] type:`, typeof f, Array.isArray(f));
          console.log(`[DEBUG] policyFiles[${idx}] keys:`, f ? Object.keys(f) : 'null/undefined');
        });
      }
    }

    // 注意：新增字段后需要 prisma generate 才能更新 InstitutionUpdateInput 类型。
    // 这里用 any 避免在未 generate 的情况下阻塞开发启动；落库前仍需执行 migrate + generate。
    const data: any = {
      englishName: dto.englishName,
      region: dto.region,
      city: dto.city,
      level: dto.level as any,
      logo: dto.logo,
      description: dto.description,
      phone: dto.phone,
      fax: dto.fax,
      email: dto.email,
      workTime: dto.workTime,
      address: dto.address,
      alliance: dto.alliance,
      tags: this.stringifyTextArray(dto.tags),
      aliases: this.stringifyTextArray(dto.aliases),
      preSurveyDays: dto.preSurveyDays,
      approvalDays: dto.approvalDays,
      ethicsDays: dto.ethicsDays,
      contractDays: dto.contractDays,
      geneticDays: dto.geneticDays,
      launchDays: dto.launchDays,
      parallelProcess: dto.parallelProcess,
      projectTypes: this.stringifyTextArray(dto.projectTypes),
      managementScope: this.stringifyTextArray(dto.managementScope),
      drugFiling: dto.drugFiling,
      deviceFiling: dto.deviceFiling,
      certDate: dto.certDate,
      deviceFilingDate: dto.deviceFilingDate,
      ethicsMeetingSchedule: dto.ethicsMeetingSchedule,
      ethicsSubmitDeadline: dto.ethicsSubmitDeadline,
      ethicsFastTrack: dto.ethicsFastTrack,
      ethicsRecognition: dto.ethicsRecognition,
      ethicsMeetingFrequency: dto.ethicsMeetingFrequency,
      ethicsMeetingForm: dto.ethicsMeetingForm,
      ethicsReviewFee: dto.ethicsReviewFee,
      ethicsRelatedPolicies: this.stringifyTextArray(dto.ethicsRelatedPolicies),
      ethicsProcessContent: dto.ethicsProcessContent,
      ethicsMaterialsContent: dto.ethicsMaterialsContent,
      ethicsPhone: dto.ethicsPhone,
      ethicsFax: dto.ethicsFax,
      ethicsEmail: dto.ethicsEmail,
      ethicsWorkTime: dto.ethicsWorkTime,
      ethicsWebsite: dto.ethicsWebsite,
      ethicsRegionCity: dto.ethicsRegionCity,
      ethicsDetailAddress: dto.ethicsDetailAddress,
      policyContent: dto.policyContent,
      // policyFiles：存 JSON（支持 string[] 或 {url,key,originalName}[]）
      policyFiles: (() => {
        if (dto.policyFiles === undefined) return undefined;
        if (Array.isArray(dto.policyFiles)) {
          if (dto.policyFiles.length === 0) return '[]';
          // 处理数组中的每个元素：如果元素本身是数组但有属性，需要转换为对象
          const cleanArray = dto.policyFiles.map((item: any) => {
            // 如果元素是数组，但可能有 url, key, originalName 属性（Node.js 数组可以有属性）
            if (Array.isArray(item)) {
              // 检查数组是否有 url, key, originalName 属性
              if ('url' in item || 'key' in item || 'originalName' in item) {
                return {
                  url: (item as any).url || '',
                  key: (item as any).key || '',
                  originalName: (item as any).originalName || '',
                };
              }
              // 如果数组的第一个元素是对象
              if (item.length > 0 && typeof item[0] === 'object' && !Array.isArray(item[0])) {
                return {
                  url: item[0].url || '',
                  key: item[0].key || '',
                  originalName: item[0].originalName || '',
                };
              }
              // 如果无法提取，返回空对象
              return {};
            }
            // 如果元素是对象，直接使用
            if (item && typeof item === 'object') {
              return {
                url: item.url || '',
                key: item.key || '',
                originalName: item.originalName || '',
              };
            }
            return item;
          }).filter((item: any) => item && typeof item === 'object' && (item.url || item.key)); // 过滤掉空对象
          const stringified = JSON.stringify(cleanArray);
          console.log('[DEBUG] policyFiles stringified:', stringified);
          return stringified;
        }
        if (typeof dto.policyFiles === 'string') return dto.policyFiles;
        const stringified = JSON.stringify(dto.policyFiles);
        console.log('[DEBUG] policyFiles (non-array) stringified:', stringified);
        return stringified;
      })(),
      extra: dto.extraJson,
      updateDate: new Date(),
    };

    if (data.tags == null && dto.extraJson) {
      const extraTags = this.parseExtraTags(dto.extraJson);
      if (extraTags.length) data.tags = this.stringifyTextArray(extraTags);
    }

    // 检查机构名称是否冲突
    if (dto.name && dto.name.trim() && dto.name.trim() !== institution.name) {
      const newName = dto.name.trim();
      // 检查新名称是否已被其他机构使用（name 不再是唯一字段，使用 findFirst）
      const existingWithSameName = await this.prisma.institution.findFirst({
        where: { 
          name: newName,
          id: { not: institution.id }, // 排除当前机构
        },
        select: { id: true, name: true },
      });

      if (existingWithSameName) {
        throw new ConflictException(`机构名称"${newName}"已被使用，请使用其他名称`);
      }

      data.name = newName;
    }

    console.log('[DEBUG] data.policyFiles before save:', data.policyFiles);

    const result = await this.prisma.institution.update({
      where: { id: institution.id },
      data,
      include: { contacts: true, departments: true, types: true },
    });

    console.log('[DEBUG] result.policyFiles after save:', (result as any).policyFiles);

    return result;
  }

  /**
   * Website：机构详情
   */
  async getWebInstitutionDetail(idOrUserId: string) {
    const byInstitutionId = await this.prisma.institution.findUnique({
      where: { id: idOrUserId },
      select: { id: true },
    });
    if (byInstitutionId) {
      return this.findOne(idOrUserId);
    }

    // fallback：当作医疗机构用户ID
    const profile = await this.getOrCreateInstitutionProfileByUserId(idOrUserId);
    return this.findOne(profile.id);
  }

  async create(createInstitutionDto: CreateInstitutionDto) {
    const { name, tags, aliases, projectTypes, managementScope, ...rest } =
      createInstitutionDto;

    // 机构名称允许为空，如果未提供则使用空字符串
    // 注册时不需要校验机构名称唯一性，只有在更新机构信息时才校验
    const finalName = name?.trim() || '';

    return this.prisma.institution.create({
      data: {
        name: finalName,
        ...rest,
        tags: this.stringifyTextArray(tags),
        aliases: this.stringifyTextArray(aliases),
        projectTypes: this.stringifyTextArray(projectTypes),
        managementScope: this.stringifyTextArray(managementScope),
      },
    });
  }

  async findAll(query: QueryInstitutionDto) {
    const {
      page = 1,
      limit = 10,
      regions,
      institutionName,
      sortBy = 'projectCount',
      sortOrder = 'desc',
    } = query;

    const skip = (page - 1) * limit;

    // 构建查询条件
    const where: Prisma.InstitutionWhereInput = {};

    if (regions && regions.length > 0) {
      where.region = { in: regions };
    }

    if (institutionName) {
      where.OR = [
        { name: { contains: institutionName } },
        { englishName: { contains: institutionName } },
      ];
    }

    // 构建排序
    const orderBy: Prisma.InstitutionOrderByWithRelationInput = {};
    if (sortBy === 'projectCount') {
      orderBy.projectCount = sortOrder;
    } else if (sortBy === 'name') {
      orderBy.name = sortOrder;
    } else if (sortBy === 'viewCount') {
      orderBy.viewCount = sortOrder;
    } else {
      orderBy.createdAt = sortOrder;
    }

    const [institutions, total] = await Promise.all([
      this.prisma.institution.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          name: true,
          englishName: true,
          level: true,
          region: true,
          icon: true,
          tags: true,
          projectCount: true,
          description: true,
          viewCount: true,
        },
      }),
      this.prisma.institution.count({ where }),
    ]);

    return {
      data: institutions.map((i) => ({
        ...i,
        tags: this.parseTextArray(i.tags),
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const institution = await this.prisma.institution.findUnique({
      where: { id },
      include: {
        contacts: true,
        departments: true,
      },
    });

    if (!institution) {
      throw new NotFoundException('机构不存在');
    }

    // 增加浏览量
    await this.prisma.institution.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });

    const tags = this.parseTextArray(institution.tags);
    const extraTags = tags.length ? [] : this.parseExtraTags(institution.extra);

    return {
      ...institution,
      tags: tags.length ? tags : extraTags,
      aliases: this.parseTextArray(institution.aliases),
      projectTypes: this.parseTextArray(institution.projectTypes),
      managementScope: this.parseTextArray(institution.managementScope),
      policyFiles: this.parseJsonValue((institution as any).policyFiles),
    };
  }

  async update(
    id: string,
    updateInstitutionDto: Partial<CreateInstitutionDto>,
  ) {
    const institution = await this.prisma.institution.findUnique({
      where: { id },
    });

    if (!institution) {
      throw new NotFoundException('机构不存在');
    }

    const { tags, aliases, projectTypes, managementScope, ...rest } =
      updateInstitutionDto;

    const data = {
      ...rest,
      tags: this.stringifyTextArray(tags),
      aliases: this.stringifyTextArray(aliases),
      projectTypes: this.stringifyTextArray(projectTypes),
      managementScope: this.stringifyTextArray(managementScope),
      updateDate: new Date(),
    };

    return this.prisma.institution.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    const institution = await this.prisma.institution.findUnique({
      where: { id },
    });

    if (!institution) {
      throw new NotFoundException('机构不存在');
    }

    await this.prisma.institution.delete({
      where: { id },
    });

    return { message: '机构删除成功' };
  }

  /**
   * Admin：获取机构列表（管理后台）
   * 不限制isPublished状态，可以查看所有机构
   */
  async getAdminList(query: QueryInstitutionDto) {
    const {
      page = 1,
      limit = 10,
      institutionName,
      keyword,
      region,
      isPublished,
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.InstitutionWhereInput = {
      name: { not: '' },
    };

    const and: Prisma.InstitutionWhereInput[] = [];

    // 机构名称筛选
    if (institutionName) {
      and.push({
        OR: [
          { name: { contains: institutionName } },
          { englishName: { contains: institutionName } },
        ],
      });
    }

    // 关键字搜索
    if (keyword) {
      const keywordConditions: Prisma.InstitutionWhereInput[] = [
        { name: { contains: keyword } },
        { englishName: { contains: keyword } },
        { address: { contains: keyword } },
        { description: { contains: keyword } },
        { tags: { contains: keyword } },
        { region: { contains: keyword } },
        { city: { contains: keyword } },
      ];

      const matchedLevels = this.mapInstitutionLevel(keyword);
      if (matchedLevels.length > 0) {
        keywordConditions.push({ level: { in: matchedLevels } });
      }

      and.push({ OR: keywordConditions });
    }

    // 地区筛选
    if (region) {
      and.push({ region: { contains: region } });
    }

    // 发布状态筛选
    if (isPublished !== undefined) {
      and.push({ isPublished: isPublished === true });
    }

    if (and.length > 0) {
      where.AND = and;
    }

    const [data, total] = await Promise.all([
      this.prisma.institution.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          englishName: true,
          level: true,
          region: true,
          city: true,
          logo: true,
          description: true,
          projectCount: true,
          viewCount: true,
          isPublished: true,
          recommendHome: true,
          userId: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.institution.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Admin：更新机构推荐首页状态
   */
  async updateRecommendHome(id: string, recommendHome: boolean) {
    const institution = await this.prisma.institution.findUnique({
      where: { id },
      select: { id: true, name: true },
    });

    if (!institution) {
      throw new NotFoundException('机构不存在');
    }

    await this.prisma.institution.update({
      where: { id },
      data: { recommendHome },
    });

    return {
      message: recommendHome ? '机构已设置为首页推荐' : '机构已取消首页推荐',
    };
  }

  /**
   * Admin：更新机构发布状态
   */
  async updatePublished(id: string, isPublished: boolean) {
    const institution = await this.prisma.institution.findUnique({
      where: { id },
    });

    if (!institution) {
      throw new NotFoundException('机构不存在');
    }

    return this.prisma.institution.update({
      where: { id },
      data: { isPublished },
    });
  }

  // 添加机构联系人
  async addContact(
    institutionId: string,
    contactData: {
      role: string;
      name: string;
      phone?: string;
      email?: string;
    },
  ) {
    const institution = await this.prisma.institution.findUnique({
      where: { id: institutionId },
    });

    if (!institution) {
      throw new NotFoundException('机构不存在');
    }

    return this.prisma.institutionContact.create({
      data: {
        institutionId,
        ...contactData,
      },
    });
  }

  // 添加科室专业组
  async addDepartment(
    institutionId: string,
    departmentData: {
      name: string;
      leader?: string;
      projectCount?: number;
      floorLocation?: string;
      projectExperience?: string;
      phase23Experience?: string;
      completedProjects?: string;
      introduction?: string;
    },
  ) {
    const institution = await this.prisma.institution.findUnique({
      where: { id: institutionId },
    });

    if (!institution) {
      throw new NotFoundException('机构不存在');
    }

    return this.prisma.department.create({
      data: {
        institutionId,
        ...departmentData,
      },
    });
  }

  // 更新科室专业组
  async updateDepartment(
    institutionId: string,
    departmentId: string,
    departmentData: {
      name?: string;
      leader?: string;
      projectCount?: number;
      floorLocation?: string;
      projectExperience?: string;
      phase23Experience?: string;
      completedProjects?: string;
      introduction?: string;
    },
  ) {
    const dept = await this.prisma.department.findUnique({
      where: { id: departmentId },
      select: { id: true, institutionId: true },
    });
    if (!dept || dept.institutionId !== institutionId) {
      throw new NotFoundException('科室不存在');
    }

    return this.prisma.department.update({
      where: { id: departmentId },
      data: departmentData,
    });
  }

  // 删除科室专业组
  async removeDepartment(institutionId: string, departmentId: string) {
    const dept = await this.prisma.department.findUnique({
      where: { id: departmentId },
      select: { id: true, institutionId: true },
    });
    if (!dept || dept.institutionId !== institutionId) {
      throw new NotFoundException('科室不存在');
    }

    await this.prisma.department.delete({ where: { id: departmentId } });
    return { message: '删除成功' };
  }

  // 获取省份地区列表
  async getRegions(params?: { level?: RegionLevel; parentCode?: string }) {
    const level = params?.level ?? RegionLevel.PROVINCE;
    const parentCode = params?.parentCode;

    const regions = await this.prisma.region.findMany({
      where: {
        isActive: true,
        level,
        ...(parentCode ? { parentCode } : {}),
      },
      orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
      select: {
        id: true,
        name: true,
        code: true,
        level: true,
        parentCode: true,
      },
    });

    return regions;
  }

  /**
   * 获取热门搜索关键字（返回搜索次数最多的4个）
   */
  async getHotSearchKeywords() {
    const keywords = await this.prisma.institutionSearchKeyword.findMany({
      orderBy: [
        { count: 'desc' },
        { updatedAt: 'desc' },
      ],
      take: 6,
      select: {
        keyword: true,
        count: true,
      },
    });

    return keywords.map((item) => ({
      keyword: item.keyword,
      count: item.count,
    }));
  }
}
