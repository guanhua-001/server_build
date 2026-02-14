import { Injectable, NotFoundException, ForbiddenException, BadRequestException, Logger, Inject, forwardRef } from '@nestjs/common';
import { PrismaService, ClaimStatus, UserType } from '../prisma';
import { CreateProjectDto } from './dto/create-project.dto';
import { Prisma } from '@prisma/client';
import { QueryProjectDto, AuditProjectDto, QueryProjectClaimDto, AuditClaimDto } from '../admin/dto/query-project.dto';
import { InstitutionsService } from '../institutions/institutions.service';

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name);
  private readonly INT_MAX = 2147483647;
  private readonly INT_MIN = -2147483648;

  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => InstitutionsService))
    private institutionsService: InstitutionsService,
  ) {}

  /**
   * 验证并限制整数值在 MySQL INT 范围内
   */
  private validateInt(
    value: number | undefined,
    fieldName: string,
    allowNegative: boolean = false,
  ): number | undefined {
    if (value === undefined || value === null) return undefined;
    if (typeof value !== 'number' || isNaN(value)) {
      throw new BadRequestException(`${fieldName} 必须是有效的数字`);
    }
    
    // 检查是否为负数（对于不允许负数的字段）
    if (!allowNegative && value < 0) {
      throw new BadRequestException(`${fieldName} 不能为负数`);
    }
    
    // 检查是否超出范围
    if (value > this.INT_MAX) {
      const maxValue = this.formatNumber(this.INT_MAX);
      throw new BadRequestException(`${fieldName} 超出允许范围，最大值不能超过 ${maxValue}`);
    }
    if (allowNegative && value < this.INT_MIN) {
      const minValue = this.formatNumber(this.INT_MIN);
      throw new BadRequestException(`${fieldName} 超出允许范围，最小值不能小于 ${minValue}`);
    }
    
    return Math.floor(value); // 确保是整数
  }

  /**
   * 格式化数字，使用千位分隔符使其更易读
   */
  private formatNumber(num: number): string {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /**
   * 验证并处理项目数据中的整数字段
   */
  private validateProjectIntFields(data: any): any {
    return {
      ...data,
      // 计划受试者人数、中心数量、目标数量、当前数量不能为负数
      plannedSubjects: this.validateInt(data.plannedSubjects, '计划受试者人数', false),
      centerCount: this.validateInt(data.centerCount, '中心数量', false),
      targetCount: this.validateInt(data.targetCount, '目标数量', false),
      currentCount: this.validateInt(data.currentCount, '当前数量', false),
      // 排序值允许负数
      sortOrder: this.validateInt(data.sortOrder, '排序', true),
    };
  }

  /**
   * 解析文本数组（从数据库字符串转换为数组）
   * 兼容 JSON 数组字符串和单个字符串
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
   * 从医疗机构 extra 字段中提取营业执照信息
   * 支持新格式（license 数组）和旧格式（qualifications 数组）
   * 返回 URL 字符串数组，用于向后兼容
   */
  private extractBusinessLicenseFromExtra(extra?: string | Record<string, unknown> | null): string[] | null {
    if (!extra) return null;
    
    let extraObj: Record<string, unknown> | null = null;
    
    // 解析 extra 字段
    if (typeof extra === 'string') {
      try {
        extraObj = JSON.parse(extra) as Record<string, unknown>;
      } catch {
        return null;
      }
    } else if (extra && typeof extra === 'object') {
      extraObj = extra as Record<string, unknown>;
    } else {
      return null;
    }
    
    if (!extraObj) return null;
    
    // 优先从 license 字段读取（新格式）
    const licenseRaw = extraObj.license;
    if (Array.isArray(licenseRaw)) {
      const urls: string[] = [];
      for (const item of licenseRaw) {
        if (item && typeof item === 'object') {
          const r = item as Record<string, unknown>;
          // 优先使用 uploadedUrl，其次使用 url
          const url = typeof r.uploadedUrl === 'string' ? r.uploadedUrl : typeof r.url === 'string' ? r.url : '';
          if (url) {
            urls.push(url);
          }
        } else if (typeof item === 'string' && item.trim()) {
          urls.push(item.trim());
        }
      }
      return urls.length > 0 ? urls : null;
    }
    
    // 兼容旧格式：从 qualifications 字段读取
    const qualificationsRaw = extraObj.qualifications;
    if (Array.isArray(qualificationsRaw)) {
      const urls: string[] = [];
      for (const q of qualificationsRaw) {
        if (q && typeof q === 'object') {
          const qr = q as Record<string, unknown>;
          // 检查是否有 files 数组
          const filesRaw = qr.files;
          if (Array.isArray(filesRaw)) {
            for (const f of filesRaw) {
              if (f && typeof f === 'object') {
                const fr = f as Record<string, unknown>;
                const url = typeof fr.uploadedUrl === 'string' ? fr.uploadedUrl : typeof fr.url === 'string' ? fr.url : '';
                if (url) {
                  urls.push(url);
                }
              } else if (typeof f === 'string' && f.trim()) {
                urls.push(f.trim());
              }
            }
          }
          // 兼容旧格式：直接有 uploadedUrl
          const uploadedUrl = typeof qr.uploadedUrl === 'string' ? qr.uploadedUrl : '';
          if (uploadedUrl && !urls.includes(uploadedUrl)) {
            urls.push(uploadedUrl);
          }
        }
      }
      return urls.length > 0 ? urls : null;
    }
    
    return null;
  }

  /**
   * 创建项目（管理后台/用户提交）
   */
  async create(createProjectDto: CreateProjectDto, defaultStatus: 'DRAFT' | 'PENDING' = 'DRAFT') {
    const { establishmentTime, ...rest } = createProjectDto;

    const data: any = {
      ...rest,
      establishmentTime: establishmentTime ? new Date(establishmentTime) : null,
      // 如果 DTO 中没有指定状态，使用默认状态
      status: (rest as any).status || defaultStatus,
    };

    // 验证并限制整数值（price 是 Decimal 类型，不需要整数验证）
    const validatedData = this.validateProjectIntFields(data);

    return this.prisma.project.create({
      data: validatedData,
    });
  }

  /**
   * 获取项目列表（前台，只显示已上架的）
   */
  async findAll(page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    // 查询条件：只显示已激活的项目
    const where = { isActive: true };

    // 先查询总数，用于调试
    const totalCount = await this.prisma.project.count();
    const activeCount = await this.prisma.project.count({ where });
    
    console.log(`[ProjectsService] findAll - 数据库总项目数: ${totalCount}, 已激活项目数: ${activeCount}`);

    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.project.count({ where }),
    ]);

    // 调试：打印查询结果
    console.log(`[ProjectsService] findAll - 查询条件:`, where);
    console.log(`[ProjectsService] findAll - 分页参数: page=${page}, limit=${limit}, skip=${skip}`);
    console.log(`[ProjectsService] findAll - 找到 ${projects.length} 条项目，总数: ${total}`);
    if (projects.length > 0) {
      console.log(`[ProjectsService] findAll - 项目列表:`, projects.map(p => ({ id: p.id, title: p.title, isActive: p.isActive })));
    }

    return {
      data: projects,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 获取项目详情
   */
  async findOne(id: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException('项目不存在');
    }

    // 查询关联的申办方机构信息（根据用户类型查询不同的表）
    let sponsorInfo: any = null;
    const sponsorId = project.sponsorId;

    if (sponsorId) {
      // 首先查询用户信息，获取用户类型
      const user = await this.prisma.user.findUnique({
        where: { id: sponsorId },
        select: { 
          id: true, 
          name: true, 
          email: true, 
          phone: true,
          userType: true,
          idCardFront: true,
          idCardBack: true,
        },
      });

      if (user) {
        // 根据用户类型查询对应的机构信息
        switch (user.userType) {
          case UserType.ENTERPRISE: {
            // 企业信息
      const company = await this.prisma.companyInfo.findUnique({
        where: { userId: sponsorId },
        select: {
          id: true,
          userId: true,
          companyName: true,
          creditCode: true,
          legalPerson: true,
          registeredCapital: true,
          establishmentDate: true,
          businessScope: true,
          registeredAddress: true,
          officeAddress: true,
          contactName: true,
          contactPhone: true,
          contactEmail: true,
          businessLicense: true,
          organizationCode: true,
          taxRegistration: true,
          mainBusiness: true,
          productServices: true,
          targetMarket: true,
          authorizationLetter: true,
        },
      });

      if (company) {
              sponsorInfo = {
                type: 'ENTERPRISE',
          id: company.id,
          userId: company.userId,
                organizationName: company.companyName,
          companyName: company.companyName,
          creditCode: company.creditCode,
          legalPerson: company.legalPerson,
          registeredCapital: company.registeredCapital,
          establishmentDate: company.establishmentDate,
          businessScope: company.businessScope,
          registeredAddress: company.registeredAddress,
          officeAddress: company.officeAddress,
          contactName: company.contactName,
          contactPhone: company.contactPhone,
          contactEmail: company.contactEmail,
          businessLicense: company.businessLicense,
          organizationCode: company.organizationCode,
          taxRegistration: company.taxRegistration,
          mainBusiness: company.mainBusiness,
          productServices: company.productServices,
          targetMarket: company.targetMarket,
          authorizationLetter: company.authorizationLetter,
        };
      } else {
              // 如果没有企业信息，使用用户基本信息
              sponsorInfo = {
                type: 'ENTERPRISE',
                id: user.id,
                userId: user.id,
                organizationName: user.name || user.email || '未知企业',
                companyName: user.name || user.email || '未知企业',
                contactPhone: user.phone,
                contactEmail: user.email,
              };
            }
            break;
          }

          case UserType.CRO: {
            // CRO机构信息
            const cro = await this.prisma.croInfo.findUnique({
              where: { userId: sponsorId },
              select: {
                id: true,
                userId: true,
                organizationName: true,
                creditCode: true,
                contactName: true,
                contactPhone: true,
                contactEmail: true,
                businessLicense: true,
                gcpProof: true,
                labCert: true,
                clinicalStages: true,
                therapeuticAreas: true,
                projectRecords: true,
                authorizationLetter: true,
              },
        });

            if (cro) {
              sponsorInfo = {
                type: 'CRO',
                id: cro.id,
                userId: cro.userId,
                organizationName: cro.organizationName,
                creditCode: cro.creditCode,
                contactName: cro.contactName,
                contactPhone: cro.contactPhone,
                contactEmail: cro.contactEmail,
                businessLicense: cro.businessLicense,
                gcpProof: cro.gcpProof,
                labCert: cro.labCert,
                clinicalStages: cro.clinicalStages,
                therapeuticAreas: cro.therapeuticAreas,
                projectRecords: cro.projectRecords,
                authorizationLetter: cro.authorizationLetter,
              };
            } else {
              sponsorInfo = {
                type: 'CRO',
            id: user.id,
            userId: user.id,
                organizationName: user.name || user.email || '未知CRO机构',
            contactPhone: user.phone,
            contactEmail: user.email,
          };
        }
            break;
          }

          case UserType.SMO: {
            // SMO机构信息
            const smo = await this.prisma.smoInfo.findUnique({
              where: { userId: sponsorId },
              select: {
                id: true,
                userId: true,
                organizationName: true,
                creditCode: true,
                contactName: true,
                contactPhone: true,
                contactEmail: true,
                businessLicense: true,
                qualifications: true,
                serviceScope: true,
                serviceRegions: true,
                cooperativeInstitutions: true,
                teamSize: true,
                professionalBackground: true,
                caseRecords: true,
                authorizationLetter: true,
              },
            });

            if (smo) {
              sponsorInfo = {
                type: 'SMO',
                id: smo.id,
                userId: smo.userId,
                organizationName: smo.organizationName,
                creditCode: smo.creditCode,
                contactName: smo.contactName,
                contactPhone: smo.contactPhone,
                contactEmail: smo.contactEmail,
                businessLicense: this.parseTextArray(smo.businessLicense),
                qualifications: smo.qualifications,
                serviceScope: smo.serviceScope,
                serviceRegions: smo.serviceRegions,
                cooperativeInstitutions: smo.cooperativeInstitutions,
                teamSize: smo.teamSize,
                professionalBackground: smo.professionalBackground,
                caseRecords: smo.caseRecords,
                authorizationLetter: this.parseTextArray(smo.authorizationLetter),
              };
            } else {
              sponsorInfo = {
                type: 'SMO',
                id: user.id,
                userId: user.id,
                organizationName: user.name || user.email || '未知SMO机构',
                contactPhone: user.phone,
                contactEmail: user.email,
              };
            }
            break;
          }

          case UserType.MEDICAL_INSTITUTION: {
            // 医疗机构信息 - 获取完整的机构详情
            try {
              const institutionProfile = await this.institutionsService.getWebInstitutionDetail(sponsorId);
              if (institutionProfile) {
                sponsorInfo = {
                  type: 'MEDICAL_INSTITUTION',
                  id: institutionProfile.id,
                  userId: sponsorId,
                  organizationName: institutionProfile.name,
                  name: institutionProfile.name,
                  englishName: institutionProfile.englishName,
                  level: institutionProfile.level,
                  region: institutionProfile.region,
                  city: institutionProfile.city,
                  contactPhone: institutionProfile.phone,
                  contactEmail: institutionProfile.email,
                  address: institutionProfile.address,
                  logo: institutionProfile.logo,
                  description: institutionProfile.description,
                  tags: institutionProfile.tags,
                  drugFiling: institutionProfile.drugFiling,
                  deviceFiling: institutionProfile.deviceFiling,
                  // 完整的机构详情数据（用于前端展示）
                  institutionProfile: institutionProfile,
                };
              } else {
                // 如果没有机构详情，使用基本信息
                const institution = await this.prisma.institution.findFirst({
                  where: { userId: sponsorId },
                  select: {
                    id: true,
                    name: true,
                    englishName: true,
                    level: true,
                    region: true,
                    city: true,
                    phone: true,
                    email: true,
                    address: true,
                    logo: true,
                    description: true,
                    tags: true,
                    drugFiling: true,
                    deviceFiling: true,
                  },
                });

                if (institution) {
                  sponsorInfo = {
                    type: 'MEDICAL_INSTITUTION',
                    id: institution.id,
                    userId: sponsorId,
                    organizationName: institution.name,
                    name: institution.name,
                    englishName: institution.englishName,
                    level: institution.level,
                    region: institution.region,
                    city: institution.city,
                    contactPhone: institution.phone,
                    contactEmail: institution.email,
                    address: institution.address,
                    logo: institution.logo,
                    description: institution.description,
                    tags: institution.tags,
                    drugFiling: institution.drugFiling,
                    deviceFiling: institution.deviceFiling,
                  };
                } else {
                  sponsorInfo = {
                    type: 'MEDICAL_INSTITUTION',
                    id: user.id,
                    userId: user.id,
                    organizationName: user.name || user.email || '未知医疗机构',
                    contactPhone: user.phone,
                    contactEmail: user.email,
                  };
                }
              }
            } catch (error) {
              this.logger.error('获取医疗机构详情失败:', error);
              // 如果获取失败，使用基本信息
              sponsorInfo = {
                type: 'MEDICAL_INSTITUTION',
                id: user.id,
                userId: user.id,
                organizationName: user.name || user.email || '未知医疗机构',
                contactPhone: user.phone,
                contactEmail: user.email,
              };
            }
            break;
          }

          case UserType.SINGLE:
          default: {
            // 个人用户，使用基本信息（包含身份证信息，即使为 null 也要包含）
            sponsorInfo = {
              type: 'SINGLE',
              id: user.id,
              userId: user.id,
              organizationName: user.name || user.email || '个人',
              contactName: user.name,
              contactPhone: user.phone,
              contactEmail: user.email,
              // 确保即使值为 null 或 undefined 也要包含这些字段
              idCardFront: user.idCardFront !== undefined ? user.idCardFront : null,
              idCardBack: user.idCardBack !== undefined ? user.idCardBack : null,
            };
            break;
          }
        }
      }
    }

    // 如果电话或邮箱仍为空，尝试从项目信息中获取（作为备选）
    if (sponsorInfo && project) {
      if (project.contactPhone && !sponsorInfo.contactPhone) {
        sponsorInfo.contactPhone = project.contactPhone;
      }
      if (project.contactEmail && !sponsorInfo.contactEmail) {
        sponsorInfo.contactEmail = project.contactEmail;
      }
      if (project.contactCompanyName && !sponsorInfo.organizationName && !sponsorInfo.companyName) {
        sponsorInfo.organizationName = project.contactCompanyName;
        if (sponsorInfo.type === 'ENTERPRISE') {
          sponsorInfo.companyName = project.contactCompanyName;
        }
      }
    } else if (!sponsorInfo && project) {
      // 如果完全没有机构信息，但项目有联系人信息，使用项目信息
      sponsorInfo = {
        type: 'UNKNOWN',
        id: sponsorId || '',
        userId: sponsorId || '',
        organizationName: project.contactCompanyName || '未知',
        contactPhone: project.contactPhone || null,
        contactEmail: project.contactEmail || null,
      };
    }

    return {
      ...project,
      company: sponsorInfo, // 保持向后兼容，但实际包含所有类型的机构信息
      sponsorInfo: sponsorInfo, // 新增字段，更明确
    };
  }

  /**
   * 更新项目
   */
  async update(id: string, updateProjectDto: Partial<CreateProjectDto>) {
    const project = await this.prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException('项目不存在');
    }

    const { establishmentTime, ...rest } = updateProjectDto;

    const data: any = {
      ...rest,
      establishmentTime: establishmentTime
        ? new Date(establishmentTime)
        : undefined,
    };

    // 验证并限制整数值
    const validatedData = this.validateProjectIntFields(data);

    // 移除 undefined 字段
    Object.keys(validatedData).forEach((key) => {
      if (validatedData[key] === undefined) {
        delete validatedData[key];
      }
    });

    return this.prisma.project.update({
      where: { id },
      data: validatedData,
    });
  }

  /**
   * 删除项目
   */
  async remove(id: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException('项目不存在');
    }

    await this.prisma.project.delete({
      where: { id },
    });

    return { message: '项目删除成功' };
  }

  /**
   * 获取首页展示的项目
   */
  async getHomeProjects(limit = 3) {
    const projects = await this.prisma.project.findMany({
      where: { isActive: true },
      take: limit,
      orderBy: { sortOrder: 'asc' },
    });
    return projects;
  }

  /**
   * 获取用户发布的项目列表
   */
  async findMyProjects(userId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        where: {
          sponsorId: userId,
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.project.count({
        where: {
          sponsorId: userId,
        },
      }),
    ]);

    return {
      data: projects,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 更新用户自己的项目（可以更新待审核、审核失败、已通过或已发布的项目）
   * 已通过(APPROVED)和已发布(PUBLISHED)的项目编辑后需要重新提交审核
   */
  async updateMyProject(id: string, userId: string, updateProjectDto: Partial<CreateProjectDto>) {
    const project = await this.prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException('项目不存在');
    }

    // 检查项目是否属于当前用户
    if (project.sponsorId !== userId) {
      throw new ForbiddenException('无权修改此项目');
    }

    // 允许更新待审核、审核失败、已通过或已发布的项目
    // 已通过(APPROVED)和已发布(PUBLISHED)的项目编辑后需要重新提交审核
    const allowedStatuses = ['PENDING', 'REJECTED', 'APPROVED', 'PUBLISHED'];
    if (!allowedStatuses.includes(project.status)) {
      throw new BadRequestException('只能修改待审核、审核失败、已通过或已发布的项目');
    }

    const { establishmentTime, ...rest } = updateProjectDto;

    const data: any = {
      ...rest,
      establishmentTime: establishmentTime
        ? new Date(establishmentTime)
        : undefined,
      // 更新后重置为待审核状态（重新提交审核）
      status: 'PENDING',
      auditReason: null,
      // 如果项目原本是已通过或已发布状态，编辑后需要重新审核，所以将 isActive 设为 false
      isActive: (project.status === 'APPROVED' || project.status === 'PUBLISHED') ? false : undefined,
    };

    // 验证并限制整数值
    const validatedData = this.validateProjectIntFields(data);

    // 移除 undefined 字段
    Object.keys(validatedData).forEach((key) => {
      if (validatedData[key] === undefined) {
        delete validatedData[key];
      }
    });

    return this.prisma.project.update({
      where: { id },
      data: validatedData,
    });
  }

  // ==================== Admin 管理方法 ====================

  /**
   * 获取所有项目（包括未上架的，用于管理后台）
   */
  async findAllForAdmin(page = 1, limit = 10, isActive?: boolean) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (isActive !== undefined) {
      where.isActive = isActive;
    }

    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.project.count({ where }),
    ]);

    return {
      data: projects,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 审核通过（上架）
   */
  async approve(id: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException('项目不存在');
    }

    return this.prisma.project.update({
      where: { id },
      data: { 
        isActive: true,
        status: 'PUBLISHED', // 审核通过设置为已发布状态
        auditedAt: new Date(),
      },
    });
  }

  /**
   * 下架
   */
  async deactivate(id: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      throw new NotFoundException('项目不存在');
    }

    return this.prisma.project.update({
      where: { id },
      data: { 
        isActive: false,
        status: 'REJECTED',
      },
    });
  }

  /**
   * 审核项目（完整逻辑，包含 auditReason 保存）
   */
  async auditProject(id: string, dto: AuditProjectDto, adminId: string) {
    this.logger.warn(`[auditProject] ========== 收到审核请求 ==========`);
    this.logger.warn(`[auditProject] projectId: ${id}`);
    this.logger.warn(`[auditProject] status: ${dto.status}`);
    this.logger.warn(`[auditProject] reason: ${dto.reason}`);
    this.logger.warn(`[auditProject] adminId: ${adminId}`);

    const project = await this.prisma.project.findUnique({ where: { id } });
    if (!project) {
      throw new NotFoundException('项目不存在');
    }

    // 审核通过设置为 PUBLISHED（已发布），审核失败设置为 REJECTED（审核失败）
    const newStatus = dto.status === 'APPROVED' ? 'PUBLISHED' : 'REJECTED';

    // 准备更新数据
    const updateData: any = {
      status: newStatus,
      isActive: dto.status === 'APPROVED', // 审核通过时激活项目，使其在前台显示
      auditorId: adminId,
      auditedAt: new Date(),
    };

    // 只有审核失败时才保存失败原因，审核通过时清空失败原因
    if (dto.status === 'REJECTED') {
      // 审核失败时，保存失败原因
      if (dto.reason && typeof dto.reason === 'string' && dto.reason.trim().length > 0) {
        updateData.auditReason = dto.reason.trim();
      } else {
        updateData.auditReason = null;
      }
      this.logger.warn(`[auditProject] 审核失败，保存失败原因: ${updateData.auditReason}`);
    } else {
      // 审核通过时清空失败原因
      updateData.auditReason = null;
      this.logger.warn('[auditProject] 审核通过，清空失败原因');
    }

    try {
      const updatedProject = await this.prisma.project.update({
        where: { id },
        data: updateData,
      });

      this.logger.warn(`[auditProject] 更新成功: status=${updatedProject.status}, auditReason=${updatedProject.auditReason}`);

      // 记录操作日志
      await this.logOperation(
        adminId,
        '项目管理',
        dto.status === 'APPROVED' ? '审核通过' : '审核拒绝',
        id,
        dto.reason,
      );

      return updatedProject;
    } catch (error) {
      this.logger.error(`[auditProject] 更新失败: projectId=${id}, error=${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  /**
   * 获取项目列表（管理后台，支持关键词搜索和状态筛选）
   */
  async getProjectList(query: QueryProjectDto) {
    const { page = 1, limit = 10, keyword, status, type, companyName } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ProjectWhereInput = {};

    if (keyword) {
      where.OR = [
        { title: { contains: keyword } },
        { projectNo: { contains: keyword } },
        { indication: { contains: keyword } },
        { contactName: { contains: keyword } },
      ];
    }

    // 如果指定了申办方名称，需要先查询符合条件的 sponsorId
    if (companyName) {
      const companies = await this.prisma.companyInfo.findMany({
        where: {
          companyName: { contains: companyName },
        },
        select: { userId: true },
      });
      const sponsorIds = companies.map((c) => c.userId);
      
      if (sponsorIds.length > 0) {
        where.sponsorId = { in: sponsorIds };
      } else {
        // 如果没有找到匹配的企业，返回空结果
        where.sponsorId = { in: [] };
      }
    }

    if (status) {
      where.status = status;
    }

    if (type) {
      where.type = type as any;
    }

    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        // 返回所有项目字段
      }),
      this.prisma.project.count({ where }),
    ]);

    // 批量获取所有项目的 sponsorId
    const sponsorIds = projects
      .map((p) => p.sponsorId)
      .filter((id): id is string => id !== null && id !== '');

    if (sponsorIds.length === 0) {
      return {
        data: projects.map((p) => ({ ...p, company: null, sponsorInfo: null })),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }

    // 批量查询所有用户信息（包含用户类型）
    const users = await this.prisma.user.findMany({
      where: { id: { in: sponsorIds } },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        userType: true,
      },
    });
    const usersMap = new Map(users.map((u) => [u.id, u]));

    // 按用户类型分组，批量查询不同类型的机构信息
    const enterpriseIds = users.filter((u) => u.userType === UserType.ENTERPRISE).map((u) => u.id);
    const institutionIds = users.filter((u) => u.userType === UserType.MEDICAL_INSTITUTION).map((u) => u.id);

    // 批量查询企业信息
    const companies = enterpriseIds.length > 0
      ? await this.prisma.companyInfo.findMany({
          where: { userId: { in: enterpriseIds } },
          select: {
            id: true,
            userId: true,
            companyName: true,
            creditCode: true,
            legalPerson: true,
            registeredCapital: true,
            establishmentDate: true,
            businessScope: true,
            registeredAddress: true,
            officeAddress: true,
            contactName: true,
            contactPhone: true,
            contactEmail: true,
            businessLicense: true,
            organizationCode: true,
            taxRegistration: true,
            mainBusiness: true,
            productServices: true,
            targetMarket: true,
            authorizationLetter: true,
          },
        })
      : [];
    const companiesMap = new Map(companies.map((c) => [c.userId, c]));

    // 组装数据，将机构信息附加到每个项目
    const projectsWithCompany = await Promise.all(
      projects.map(async (project) => {
        let companyInfo: any = null;
        let sponsorInfo: any = null;
        const sponsorId = project.sponsorId;

        if (sponsorId && usersMap.has(sponsorId)) {
          const user = usersMap.get(sponsorId)!;

          switch (user.userType) {
            case UserType.ENTERPRISE: {
              const company = companiesMap.get(sponsorId);
              if (company) {
                companyInfo = {
                  id: company.id,
                  userId: company.userId,
                  companyName: company.companyName,
                  creditCode: company.creditCode,
                  legalPerson: company.legalPerson,
                  registeredCapital: company.registeredCapital,
                  establishmentDate: company.establishmentDate,
                  businessScope: company.businessScope,
                  registeredAddress: company.registeredAddress,
                  officeAddress: company.officeAddress,
                  contactName: company.contactName,
                  contactPhone: company.contactPhone,
                  contactEmail: company.contactEmail,
                  businessLicense: company.businessLicense,
                  organizationCode: company.organizationCode,
                  taxRegistration: company.taxRegistration,
                  mainBusiness: company.mainBusiness,
                  productServices: company.productServices,
                  targetMarket: company.targetMarket,
                  authorizationLetter: company.authorizationLetter,
                };
                sponsorInfo = {
                  type: 'ENTERPRISE',
                  ...companyInfo,
                  organizationName: company.companyName,
                };
              } else {
                companyInfo = {
                  id: user.id,
                  userId: user.id,
                  companyName: user.name || user.email || '未知企业',
                  contactPhone: user.phone,
                  contactEmail: user.email,
                };
                sponsorInfo = {
                  type: 'ENTERPRISE',
                  ...companyInfo,
                  organizationName: companyInfo.companyName,
                };
              }
              break;
            }

            case UserType.MEDICAL_INSTITUTION: {
              try {
                const institutionProfile = await this.institutionsService.getWebInstitutionDetail(sponsorId);
                if (institutionProfile) {
                  // 从 extra 字段中提取营业执照信息
                  const institutionProfileAny = institutionProfile as any;
                  const extra = institutionProfileAny.extra;
                  const businessLicenseUrls = this.extractBusinessLicenseFromExtra(extra);

                  // 调试日志
                  this.logger.debug(`[getProjectList] 医疗机构 ${sponsorId} - extra 类型: ${typeof extra}, businessLicenseUrls: ${JSON.stringify(businessLicenseUrls)}`);

                  // 确保 institutionProfile 包含完整的 extra 字段（参照 getMemberDetail 的实现）
                  sponsorInfo = {
                    type: 'MEDICAL_INSTITUTION',
                    id: institutionProfile.id,
                    userId: sponsorId,
                    organizationName: institutionProfile.name,
                    name: institutionProfile.name,
                    englishName: institutionProfile.englishName,
                    level: institutionProfile.level,
                    region: institutionProfile.region,
                    city: institutionProfile.city,
                    contactPhone: institutionProfile.phone,
                    contactEmail: institutionProfile.email,
                    address: institutionProfile.address,
                    logo: institutionProfile.logo,
                    description: institutionProfile.description,
                    tags: institutionProfile.tags,
                    drugFiling: institutionProfile.drugFiling,
                    deviceFiling: institutionProfile.deviceFiling,
                    businessLicense: businessLicenseUrls, // 直接使用数组，不要使用 || null，确保数组被正确传递
                    // 确保 institutionProfile 包含完整的 extra 字段，以便前端可以自己解析
                    institutionProfile: {
                      ...institutionProfileAny,
                      extra: extra, // 明确包含 extra 字段
                    },
                  };
                  
                  // 调试日志：确认 sponsorInfo 中的 businessLicense
                  this.logger.debug(`[getProjectList] sponsorInfo.businessLicense 设置后: ${JSON.stringify(sponsorInfo.businessLicense)}`);
                  
                  // 为了向后兼容，也设置 companyInfo
                  companyInfo = {
                    id: institutionProfile.id,
                    userId: sponsorId,
                    companyName: institutionProfile.name,
                    organizationName: institutionProfile.name,
                    contactPhone: institutionProfile.phone,
                    contactEmail: institutionProfile.email,
                    businessLicense: businessLicenseUrls, // 直接使用数组
                  };
                } else {
                  sponsorInfo = {
                    type: 'MEDICAL_INSTITUTION',
                    id: user.id,
                    userId: user.id,
                    organizationName: user.name || user.email || '未知医疗机构',
                    contactPhone: user.phone,
                    contactEmail: user.email,
                  };
                  companyInfo = {
                    id: user.id,
                    userId: user.id,
                    companyName: user.name || user.email || '未知医疗机构',
                    contactPhone: user.phone,
                    contactEmail: user.email,
                  };
                }
              } catch (error) {
                this.logger.error('获取医疗机构详情失败:', error);
                sponsorInfo = {
                  type: 'MEDICAL_INSTITUTION',
                  id: user.id,
                  userId: user.id,
                  organizationName: user.name || user.email || '未知医疗机构',
                  contactPhone: user.phone,
                  contactEmail: user.email,
                };
                companyInfo = {
                  id: user.id,
                  userId: user.id,
                  companyName: user.name || user.email || '未知医疗机构',
                  contactPhone: user.phone,
                  contactEmail: user.email,
                };
              }
              break;
            }

            default: {
              // 其他类型，使用用户基本信息
              companyInfo = {
                id: user.id,
                userId: user.id,
                companyName: user.name || user.email || '未知',
                contactPhone: user.phone,
                contactEmail: user.email,
              };
              sponsorInfo = {
                type: 'UNKNOWN',
                id: user.id,
                userId: user.id,
                organizationName: user.name || user.email || '未知',
                contactPhone: user.phone,
                contactEmail: user.email,
              };
              break;
            }
          }
        }

        // 如果电话或邮箱仍为空，尝试从项目信息中获取（作为备选）
        if (sponsorInfo && project) {
          if (project.contactPhone && !sponsorInfo.contactPhone) {
            sponsorInfo.contactPhone = project.contactPhone;
          }
          if (project.contactEmail && !sponsorInfo.contactEmail) {
            sponsorInfo.contactEmail = project.contactEmail;
          }
          if (project.contactCompanyName && !sponsorInfo.organizationName && !sponsorInfo.companyName) {
            sponsorInfo.organizationName = project.contactCompanyName;
            if (sponsorInfo.type === 'ENTERPRISE') {
              sponsorInfo.companyName = project.contactCompanyName;
            }
          }
        } else if (!sponsorInfo && project) {
          // 如果完全没有机构信息，但项目有联系人信息，使用项目信息
          companyInfo = {
            id: sponsorId || '',
            userId: sponsorId || '',
            companyName: project.contactCompanyName || '未知',
            contactPhone: project.contactPhone || null,
            contactEmail: project.contactEmail || null,
          };
          sponsorInfo = {
            type: 'UNKNOWN',
            id: sponsorId || '',
            userId: sponsorId || '',
            organizationName: project.contactCompanyName || '未知',
            contactPhone: project.contactPhone || null,
            contactEmail: project.contactEmail || null,
          };
        }

        // 调试日志：检查 sponsorInfo 中的 businessLicense
        if (sponsorInfo && sponsorInfo.type === 'MEDICAL_INSTITUTION') {
          this.logger.debug(`[getProjectList] 返回前 sponsorInfo.businessLicense: ${JSON.stringify(sponsorInfo.businessLicense)}`);
          this.logger.debug(`[getProjectList] 返回前 sponsorInfo 完整对象: ${JSON.stringify(Object.keys(sponsorInfo))}`);
        }

        const result = {
          ...project,
          company: companyInfo, // 保持向后兼容
          sponsorInfo: sponsorInfo, // 新增字段
        };
        
        // 调试日志：检查最终返回的数据
        if (sponsorInfo && sponsorInfo.type === 'MEDICAL_INSTITUTION') {
          this.logger.debug(`[getProjectList] 最终返回 result.sponsorInfo.businessLicense: ${JSON.stringify((result as any).sponsorInfo?.businessLicense)}`);
        }
        
        return result;
      })
    );

    return {
      data: projectsWithCompany,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * 获取待审核项目列表
   * 包含 PENDING（待审核）和 REJECTED（审核拒绝）状态，因为被拒绝的项目可以重新提交审核
   */
  async getPendingProjects(query: QueryProjectDto) {
    const { page = 1, limit = 10, keyword, type } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ProjectWhereInput = {
      status: {
        in: ['PENDING', 'REJECTED'],
      },
    };

    if (keyword) {
      where.OR = [
        { title: { contains: keyword } },
        { projectNo: { contains: keyword } },
        { indication: { contains: keyword } },
        { contactName: { contains: keyword } },
      ];
    }

    if (type) {
      where.type = type as any;
    }

    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        // 返回所有项目字段，以便后续关联机构信息
      }),
      this.prisma.project.count({ where }),
    ]);

    // 批量获取所有项目的 sponsorId
    const sponsorIds = projects
      .map((p) => p.sponsorId)
      .filter((id): id is string => id !== null && id !== '');

    if (sponsorIds.length === 0) {
      return {
        data: projects.map((p) => ({ ...p, company: null, sponsorInfo: null })),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }

    // 批量查询所有用户信息（包含用户类型和身份证信息）
    const users = await this.prisma.user.findMany({
      where: { id: { in: sponsorIds } },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        userType: true,
        idCardFront: true,
        idCardBack: true,
      },
    });
    const usersMap = new Map(users.map((u) => [u.id, u]));

    // 按用户类型分组，批量查询不同类型的机构信息
    const enterpriseIds = users.filter((u) => u.userType === UserType.ENTERPRISE).map((u) => u.id);
    const croIds = users.filter((u) => u.userType === UserType.CRO).map((u) => u.id);
    const smoIds = users.filter((u) => u.userType === UserType.SMO).map((u) => u.id);
    const institutionIds = users.filter((u) => u.userType === UserType.MEDICAL_INSTITUTION).map((u) => u.id);

    // 批量查询企业信息
    const companies = enterpriseIds.length > 0
      ? await this.prisma.companyInfo.findMany({
          where: { userId: { in: enterpriseIds } },
          select: {
            id: true,
            userId: true,
            companyName: true,
            creditCode: true,
            legalPerson: true,
            registeredCapital: true,
            establishmentDate: true,
            businessScope: true,
            registeredAddress: true,
            officeAddress: true,
            contactName: true,
            contactPhone: true,
            contactEmail: true,
            businessLicense: true,
            organizationCode: true,
            taxRegistration: true,
            mainBusiness: true,
            productServices: true,
            targetMarket: true,
            authorizationLetter: true,
          },
        })
      : [];
    const companiesMap = new Map(companies.map((c) => [c.userId, c]));

    // 批量查询CRO信息
    const cros = croIds.length > 0
      ? await this.prisma.croInfo.findMany({
          where: { userId: { in: croIds } },
          select: {
            id: true,
            userId: true,
            organizationName: true,
            creditCode: true,
            contactName: true,
            contactPhone: true,
            contactEmail: true,
            businessLicense: true,
            gcpProof: true,
            labCert: true,
            clinicalStages: true,
            therapeuticAreas: true,
            projectRecords: true,
            authorizationLetter: true,
          },
        })
      : [];
    const crosMap = new Map(cros.map((c) => [c.userId, c]));

    // 批量查询SMO信息
    const smos = smoIds.length > 0
      ? await this.prisma.smoInfo.findMany({
          where: { userId: { in: smoIds } },
          select: {
            id: true,
            userId: true,
            organizationName: true,
            creditCode: true,
            contactName: true,
            contactPhone: true,
            contactEmail: true,
            businessLicense: true,
            qualifications: true,
            serviceScope: true,
            serviceRegions: true,
            cooperativeInstitutions: true,
            teamSize: true,
            professionalBackground: true,
            caseRecords: true,
            authorizationLetter: true,
          },
        })
      : [];
    const smosMap = new Map(smos.map((s) => [s.userId, s]));

    // 组装数据，为每个项目构建 sponsorInfo
    const projectsWithSponsorInfo = await Promise.all(
      projects.map(async (project) => {
        let sponsorInfo: any = null;
        const sponsorId = project.sponsorId;

        if (sponsorId && usersMap.has(sponsorId)) {
          const user = usersMap.get(sponsorId)!;

          switch (user.userType) {
            case UserType.ENTERPRISE: {
              const company = companiesMap.get(sponsorId);
              if (company) {
                sponsorInfo = {
                  type: 'ENTERPRISE',
                  id: company.id,
                  userId: company.userId,
                  organizationName: company.companyName,
                  companyName: company.companyName,
                  creditCode: company.creditCode,
                  legalPerson: company.legalPerson,
                  registeredCapital: company.registeredCapital,
                  establishmentDate: company.establishmentDate,
                  businessScope: company.businessScope,
                  registeredAddress: company.registeredAddress,
                  officeAddress: company.officeAddress,
                  contactName: company.contactName,
                  contactPhone: company.contactPhone,
                  contactEmail: company.contactEmail,
                  businessLicense: company.businessLicense,
                  organizationCode: company.organizationCode,
                  taxRegistration: company.taxRegistration,
                  mainBusiness: company.mainBusiness,
                  productServices: company.productServices,
                  targetMarket: company.targetMarket,
                  authorizationLetter: company.authorizationLetter,
                };
              } else {
                sponsorInfo = {
                  type: 'ENTERPRISE',
                  id: user.id,
                  userId: user.id,
                  organizationName: user.name || user.email || '未知企业',
                  companyName: user.name || user.email || '未知企业',
                  contactPhone: user.phone,
                  contactEmail: user.email,
                };
              }
              break;
            }

            case UserType.CRO: {
              const cro = crosMap.get(sponsorId);
              if (cro) {
                sponsorInfo = {
                  type: 'CRO',
                  id: cro.id,
                  userId: cro.userId,
                  organizationName: cro.organizationName,
                  creditCode: cro.creditCode,
                  contactName: cro.contactName,
                  contactPhone: cro.contactPhone,
                  contactEmail: cro.contactEmail,
                  businessLicense: cro.businessLicense,
                  gcpProof: cro.gcpProof,
                  labCert: cro.labCert,
                  clinicalStages: cro.clinicalStages,
                  therapeuticAreas: cro.therapeuticAreas,
                  projectRecords: cro.projectRecords,
                  authorizationLetter: cro.authorizationLetter,
                };
              } else {
                sponsorInfo = {
                  type: 'CRO',
                  id: user.id,
                  userId: user.id,
                  organizationName: user.name || user.email || '未知CRO机构',
                  contactPhone: user.phone,
                  contactEmail: user.email,
                };
              }
              break;
            }

            case UserType.SMO: {
              const smo = smosMap.get(sponsorId);
              if (smo) {
                sponsorInfo = {
                  type: 'SMO',
                  id: smo.id,
                  userId: smo.userId,
                  organizationName: smo.organizationName,
                  creditCode: smo.creditCode,
                  contactName: smo.contactName,
                  contactPhone: smo.contactPhone,
                  contactEmail: smo.contactEmail,
                  businessLicense: this.parseTextArray(smo.businessLicense),
                  qualifications: smo.qualifications,
                  serviceScope: smo.serviceScope,
                  serviceRegions: smo.serviceRegions,
                  cooperativeInstitutions: smo.cooperativeInstitutions,
                  teamSize: smo.teamSize,
                  professionalBackground: smo.professionalBackground,
                  caseRecords: smo.caseRecords,
                  authorizationLetter: this.parseTextArray(smo.authorizationLetter),
                };
              } else {
                sponsorInfo = {
                  type: 'SMO',
                  id: user.id,
                  userId: user.id,
                  organizationName: user.name || user.email || '未知SMO机构',
                  contactPhone: user.phone,
                  contactEmail: user.email,
                };
              }
              break;
            }

            case UserType.MEDICAL_INSTITUTION: {
              try {
                const institutionProfile = await this.institutionsService.getWebInstitutionDetail(sponsorId);
                if (institutionProfile) {
                  // 从 extra 字段中提取营业执照信息
                  const institutionProfileAny = institutionProfile as any;
                  const extra = institutionProfileAny.extra;
                  const businessLicenseUrls = this.extractBusinessLicenseFromExtra(extra);

                  // 调试日志
                  this.logger.debug(`[getPendingProjects] 医疗机构 ${sponsorId} - extra 类型: ${typeof extra}, businessLicenseUrls: ${JSON.stringify(businessLicenseUrls)}`);

                  // 确保 institutionProfile 包含完整的 extra 字段（参照 getMemberDetail 的实现）
                  sponsorInfo = {
                    type: 'MEDICAL_INSTITUTION',
                    id: institutionProfile.id,
                    userId: sponsorId,
                    organizationName: institutionProfile.name,
                    name: institutionProfile.name,
                    englishName: institutionProfile.englishName,
                    level: institutionProfile.level,
                    region: institutionProfile.region,
                    city: institutionProfile.city,
                    contactPhone: institutionProfile.phone,
                    contactEmail: institutionProfile.email,
                    address: institutionProfile.address,
                    logo: institutionProfile.logo,
                    description: institutionProfile.description,
                    tags: institutionProfile.tags,
                    drugFiling: institutionProfile.drugFiling,
                    deviceFiling: institutionProfile.deviceFiling,
                    businessLicense: businessLicenseUrls, // 直接使用数组，不要使用 || null，确保数组被正确传递
                    // 确保 institutionProfile 包含完整的 extra 字段，以便前端可以自己解析
                    institutionProfile: {
                      ...institutionProfileAny,
                      extra: extra, // 明确包含 extra 字段
                    },
                  };
                  
                  // 调试日志：确认 sponsorInfo 中的 businessLicense
                  this.logger.debug(`[getPendingProjects] sponsorInfo.businessLicense 设置后: ${JSON.stringify(sponsorInfo.businessLicense)}`);
                } else {
                  sponsorInfo = {
                    type: 'MEDICAL_INSTITUTION',
                    id: user.id,
                    userId: user.id,
                    organizationName: user.name || user.email || '未知医疗机构',
                    contactPhone: user.phone,
                    contactEmail: user.email,
                  };
                }
              } catch (error) {
                this.logger.error('获取医疗机构详情失败:', error);
                sponsorInfo = {
                  type: 'MEDICAL_INSTITUTION',
                  id: user.id,
                  userId: user.id,
                  organizationName: user.name || user.email || '未知医疗机构',
                  contactPhone: user.phone,
                  contactEmail: user.email,
                };
              }
              break;
            }

            case UserType.SINGLE:
            default: {
              // 个人用户，包含身份证信息（参考会员详情接口的实现方式）
              // 使用 Object.assign 确保所有字段都被包含，即使值为 null
              sponsorInfo = Object.assign(
                {
                  type: 'SINGLE',
                  id: user.id,
                  userId: user.id,
                  organizationName: user.name || user.email || '个人',
                  contactName: user.name,
                  contactPhone: user.phone,
                  contactEmail: user.email,
                },
                // 确保身份证字段始终被包含
                {
                  idCardFront: user.idCardFront !== undefined ? user.idCardFront : null,
                  idCardBack: user.idCardBack !== undefined ? user.idCardBack : null,
                }
              );
              break;
            }
          }
        }

        // 如果电话或邮箱仍为空，尝试从项目信息中获取（作为备选）
        if (sponsorInfo && project) {
          if (project.contactPhone && !sponsorInfo.contactPhone) {
            sponsorInfo.contactPhone = project.contactPhone;
          }
          if (project.contactEmail && !sponsorInfo.contactEmail) {
            sponsorInfo.contactEmail = project.contactEmail;
          }
          if (project.contactCompanyName && !sponsorInfo.organizationName && !sponsorInfo.companyName) {
            sponsorInfo.organizationName = project.contactCompanyName;
            if (sponsorInfo.type === 'ENTERPRISE') {
              sponsorInfo.companyName = project.contactCompanyName;
            }
          }
        } else if (!sponsorInfo && project) {
          // 如果完全没有机构信息，但项目有联系人信息，使用项目信息
          sponsorInfo = {
            type: 'UNKNOWN',
            id: sponsorId || '',
            userId: sponsorId || '',
            organizationName: project.contactCompanyName || '未知',
            contactPhone: project.contactPhone || null,
            contactEmail: project.contactEmail || null,
          };
        }

        // 调试日志：检查 sponsorInfo 中的 businessLicense
        if (sponsorInfo && sponsorInfo.type === 'MEDICAL_INSTITUTION') {
          this.logger.debug(`[getPendingProjects] 返回前 sponsorInfo.businessLicense: ${JSON.stringify(sponsorInfo.businessLicense)}`);
          this.logger.debug(`[getPendingProjects] 返回前 sponsorInfo 完整对象: ${JSON.stringify(Object.keys(sponsorInfo))}`);
        }

        const result = {
          ...project,
          company: sponsorInfo, // 保持向后兼容
          sponsorInfo: sponsorInfo, // 新增字段
        };
        
        // 调试日志：检查最终返回的数据
        if (sponsorInfo && sponsorInfo.type === 'MEDICAL_INSTITUTION') {
          this.logger.debug(`[getPendingProjects] 最终返回 result.sponsorInfo.businessLicense: ${JSON.stringify((result as any).sponsorInfo?.businessLicense)}`);
        }
        
        return result;
      }),
    );

    return {
      data: projectsWithSponsorInfo,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * 获取项目认领列表
   */
  async getProjectClaimList(query: QueryProjectClaimDto) {
    const { page = 1, limit = 10, status, projectId, projectTitle, companyName, institutionName } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ProjectClaimWhereInput = {};

    if (status) {
      where.status = { equals: status as ClaimStatus };
    }

    if (projectId) {
      where.projectId = { equals: projectId };
    }

    // 收集所有需要筛选的项目ID（取交集）
    let projectIdFilters: string[] | null = null;

    // 如果指定了项目ID，先加入筛选列表
    if (projectId) {
      projectIdFilters = [projectId];
    }

    // 如果指定了项目名称，需要先查询符合条件的项目ID
    if (projectTitle) {
      const projects = await this.prisma.project.findMany({
        where: {
          title: { contains: projectTitle },
        },
        select: { id: true },
      });
      const projectIds = projects.map((p) => p.id);
      
      if (projectIds.length > 0) {
        // 如果已有筛选条件，取交集
        if (projectIdFilters) {
          projectIdFilters = projectIdFilters.filter(id => projectIds.includes(id));
        } else {
          projectIdFilters = projectIds;
        }
      } else {
        // 如果没有找到匹配的项目，返回空结果
        projectIdFilters = [];
      }
    }

    // 如果指定了申办方名称，需要先查询符合条件的 sponsorId
    if (companyName) {
      const companies = await this.prisma.companyInfo.findMany({
        where: {
          companyName: { contains: companyName },
        },
        select: { userId: true },
      });
      const sponsorIds = companies.map((c) => c.userId);
      
      if (sponsorIds.length > 0) {
        // 查询这些申办方的项目ID
        const sponsorProjects = await this.prisma.project.findMany({
          where: {
            sponsorId: { in: sponsorIds },
          },
          select: { id: true },
        });
        const sponsorProjectIds = sponsorProjects.map((p) => p.id);
        
        if (sponsorProjectIds.length > 0) {
          // 如果已有筛选条件，取交集
          if (projectIdFilters) {
            projectIdFilters = projectIdFilters.filter(id => sponsorProjectIds.includes(id));
          } else {
            projectIdFilters = sponsorProjectIds;
          }
        } else {
          projectIdFilters = [];
        }
      } else {
        // 如果没有找到匹配的企业，返回空结果
        projectIdFilters = [];
      }
    }

    // 应用项目ID筛选
    if (projectIdFilters !== null) {
      if (projectIdFilters.length > 0) {
        where.projectId = { in: projectIdFilters };
      } else {
        // 如果没有匹配的项目，返回空结果
        where.projectId = { in: [] };
      }
    }

    // 如果指定了参与机构名称，需要先查询符合条件的机构用户ID
    if (institutionName) {
      const institutions = await this.prisma.institution.findMany({
        where: {
          name: { contains: institutionName },
        },
        select: { userId: true },
      });
      const institutionUserIds = institutions
        .map((i) => i.userId)
        .filter((id): id is string => id !== null && id !== '');
      
      if (institutionUserIds.length > 0) {
        where.userId = { in: institutionUserIds };
      } else {
        // 如果没有找到匹配的机构，返回空结果
        where.userId = { in: [] };
      }
    }

    const [claims, total] = await Promise.all([
      this.prisma.projectClaim.findMany({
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
      this.prisma.projectClaim.count({ where }),
    ]);

    // 批量获取所有需要的用户ID和项目ID
    const userIds = claims
      .map((c) => c.userId)
      .filter((id): id is string => id !== null && id !== '');
    const sponsorIds = claims
      .map((c) => c.project?.sponsorId)
      .filter((id): id is string => id !== null && id !== '');

    // 批量查询机构信息（通过用户ID）
    const institutionsByUserId = userIds.length > 0
      ? await this.prisma.institution.findMany({
        where: { userId: { in: userIds } },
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
    const claimsWithDetails = claims.map((claim) => {
      // 获取认领者机构信息（通过用户ID）
      let institutionInfo: { id: string; name: string; phone?: string | null; email?: string | null } | null = null;
      if (claim.userId) {
        const inst = institutionsMapByUserId.get(claim.userId);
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
      const sponsorId = claim.project?.sponsorId;

      if (sponsorId) {
        // 优先从 companyInfo 表查询
        const company = companiesMap.get(sponsorId);
        if (company) {
          companyInfo = {
            id: company.id,
            companyName: company.companyName,
            contactPhone: company.contactPhone || null,
            contactEmail: company.contactEmail || null,
          };
        } else if (usersMap.has(sponsorId)) {
          // 如果没有 companyInfo，但从 User 表找到了企业用户，使用用户名称作为企业名称
          const user = usersMap.get(sponsorId)!;
          companyInfo = {
            id: user.id,
            companyName: user.name || user.email || '未知企业',
            contactPhone: user.phone || null,
            contactEmail: user.email || null,
          };
        }
      }

      // 如果电话或邮箱仍为空，尝试从项目信息中获取（作为备选）
      if (companyInfo && claim.project) {
        if (claim.project.contactPhone && !companyInfo.contactPhone) {
          companyInfo.contactPhone = claim.project.contactPhone;
        }
        if (claim.project.contactEmail && !companyInfo.contactEmail) {
          companyInfo.contactEmail = claim.project.contactEmail;
        }
        if (claim.project.contactCompanyName && !companyInfo.companyName) {
          companyInfo.companyName = claim.project.contactCompanyName;
        }
      } else if (!companyInfo && claim.project) {
        // 如果完全没有 companyInfo，但项目有联系人信息，使用项目信息
        companyInfo = {
          id: sponsorId || '',
          companyName: claim.project.contactCompanyName || '未知企业',
          contactPhone: claim.project.contactPhone || null,
          contactEmail: claim.project.contactEmail || null,
        };
      }

      return {
        ...claim,
        institution: institutionInfo,
        company: companyInfo,
      };
    });

    return {
      data: claimsWithDetails,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 审核项目认领
   */
  async auditProjectClaim(id: string, dto: AuditClaimDto, adminId: string) {
    const claim = await this.prisma.projectClaim.findUnique({ where: { id } });
    if (!claim) {
      throw new NotFoundException('认领记录不存在');
    }

    const newStatus = dto.status === 'APPROVED' ? 'APPROVED' : 'REJECTED';

    await this.prisma.projectClaim.update({
      where: { id },
      data: {
        status: newStatus,
        reason: dto.reason,
        auditorId: adminId,
        auditedAt: new Date(),
      },
    });

    await this.logOperation(
      adminId,
      '项目认领管理',
      dto.status === 'APPROVED' ? '认领通过' : '认领拒绝',
      id,
      dto.reason,
    );

    return { message: dto.status === 'APPROVED' ? '认领已通过' : '认领已拒绝' };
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

