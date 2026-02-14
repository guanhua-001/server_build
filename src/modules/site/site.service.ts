import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, PrismaService } from '../prisma';

import {
  CreateContactMessageDto,
  QueryContactMessageDto,
  UpdateContactMessageDto,
  UpdateSiteAboutDto,
  UpdateSiteContactDto,
  UpdateSiteFooterDto,
  UpdateSiteHomeDto,
  UpdateSiteMetaDto,
  UpdateSitePrivacyDto,
  UpdateSiteServiceDto,
  UpdateSiteTermsDto,
  UpdateSiteProjectDto,
} from './dto';

const ABOUT_KEY = 'default';
const CONTACT_KEY = 'default';
const FOOTER_KEY = 'default';
const HOME_KEY = 'default';
const META_KEY = 'default';
const SERVICE_KEY = 'default';
const TERMS_KEY = 'default';
const PRIVACY_KEY = 'default';

@Injectable()
export class SiteService {
  constructor(private prisma: PrismaService) {}

  // ==================== Public: About ====================

  async getAbout() {
    const about = await this.prisma.siteAbout.findUnique({
      where: { key: ABOUT_KEY },
      include: {
        stats: { orderBy: { sortOrder: 'asc' } },
        values: { orderBy: { sortOrder: 'asc' } },
        teamMembers: { orderBy: { sortOrder: 'asc' } },
        milestones: { orderBy: { sortOrder: 'asc' } },
      },
    });

    if (!about) {
      const created = await this.createDefaultAbout();
      return this.toAboutResponse(created);
    }

    return this.toAboutResponse(about);
  }

  async updateAbout(dto: UpdateSiteAboutDto) {
    return this.prisma.$transaction(async (tx) => {
      const about = await tx.siteAbout.upsert({
        where: { key: ABOUT_KEY },
        create: {
          key: ABOUT_KEY,
          heroTitle: dto.heroTitle,
          heroDescription: dto.heroDescription ?? null,
          missionTitle: dto.missionTitle,
          missionContent1: dto.missionContent1 ?? null,
          missionContent2: dto.missionContent2 ?? null,
          milestonesTitle: dto.milestonesTitle,
          teamTitle: dto.teamTitle,
        },
        update: {
          heroTitle: dto.heroTitle,
          heroDescription: dto.heroDescription ?? null,
          missionTitle: dto.missionTitle,
          missionContent1: dto.missionContent1 ?? null,
          missionContent2: dto.missionContent2 ?? null,
          milestonesTitle: dto.milestonesTitle,
          teamTitle: dto.teamTitle,
        },
      });

      await tx.siteAboutStat.deleteMany({ where: { aboutId: about.id } });
      await tx.siteAboutValue.deleteMany({ where: { aboutId: about.id } });
      await tx.siteAboutTeamMember.deleteMany({ where: { aboutId: about.id } });
      await tx.siteAboutMilestone.deleteMany({ where: { aboutId: about.id } });

      await tx.siteAboutStat.createMany({
        data: dto.stats.map((s, idx) => ({
          aboutId: about.id,
          label: s.label,
          value: s.value,
          sortOrder: s.sortOrder ?? idx,
        })),
      });
      await tx.siteAboutValue.createMany({
        data: dto.values.map((v, idx) => ({
          aboutId: about.id,
          icon: v.icon ?? null,
          title: v.title,
          description: v.description ?? null,
          sortOrder: v.sortOrder ?? idx,
        })),
      });
      await tx.siteAboutTeamMember.createMany({
        data: dto.team.map((m, idx) => ({
          aboutId: about.id,
          name: m.name,
          role: m.role,
          description: m.description ?? null,
          imageUrl: m.image ?? null,
          sortOrder: m.sortOrder ?? idx,
        })),
      });
      await tx.siteAboutMilestone.createMany({
        data: dto.milestones.map((mm, idx) => ({
          aboutId: about.id,
          year: mm.year,
          event: mm.event,
          sortOrder: mm.sortOrder ?? idx,
        })),
      });

      const refreshed = await tx.siteAbout.findUnique({
        where: { id: about.id },
        include: {
          stats: { orderBy: { sortOrder: 'asc' } },
          values: { orderBy: { sortOrder: 'asc' } },
          teamMembers: { orderBy: { sortOrder: 'asc' } },
          milestones: { orderBy: { sortOrder: 'asc' } },
        },
      });

      // upsert 后一定存在
      return this.toAboutResponse(refreshed!);
    });
  }

  // ==================== Public: Contact ====================

  async getContact() {
    const contact = await this.prisma.siteContact.findUnique({
      where: { key: CONTACT_KEY },
      include: {
        infos: { orderBy: { sortOrder: 'asc' } },
        offices: { orderBy: { sortOrder: 'asc' } },
        socialLinks: { orderBy: { sortOrder: 'asc' } },
        inquiryTypes: { orderBy: { sortOrder: 'asc' } },
      },
    });

    if (!contact) {
      const created = await this.createDefaultContact();
      return this.toContactResponse(created);
    }

    return this.toContactResponse(contact);
  }

  async updateContact(dto: UpdateSiteContactDto) {
    return this.prisma.$transaction(async (tx) => {
      const contact = await tx.siteContact.upsert({
        where: { key: CONTACT_KEY },
        create: {
          key: CONTACT_KEY,
          heroTitle: dto.heroTitle,
          heroDescription: dto.heroDescription ?? null,
          formTitle: dto.formTitle,
          infoTitle: dto.infoTitle,
          socialTitle: dto.socialTitle,
          officeTitle: dto.officeTitle,
          mapTitle: dto.mapTitle ?? null,
        },
        update: {
          heroTitle: dto.heroTitle,
          heroDescription: dto.heroDescription ?? null,
          formTitle: dto.formTitle,
          infoTitle: dto.infoTitle,
          socialTitle: dto.socialTitle,
          officeTitle: dto.officeTitle,
          mapTitle: dto.mapTitle ?? null,
        },
      });

      await tx.siteContactInfo.deleteMany({ where: { contactId: contact.id } });
      await tx.siteOffice.deleteMany({ where: { contactId: contact.id } });
      await tx.siteSocialLink.deleteMany({ where: { contactId: contact.id } });
      await tx.siteInquiryType.deleteMany({ where: { contactId: contact.id } });

      await tx.siteContactInfo.createMany({
        data: dto.contactInfo.map((i, idx) => ({
          contactId: contact.id,
          icon: i.icon ?? null,
          title: i.title,
          content: i.content,
          sortOrder: i.sortOrder ?? idx,
        })),
      });
      await tx.siteOffice.createMany({
        data: dto.offices.map((o, idx) => ({
          contactId: contact.id,
          city: o.city,
          address: o.address,
          type: o.type ?? null,
          sortOrder: o.sortOrder ?? idx,
        })),
      });
      await tx.siteSocialLink.createMany({
        data: dto.socialLinks.map((s, idx) => ({
          contactId: contact.id,
          platform: s.platform,
          icon: s.icon ?? null,
          url: s.url,
          sortOrder: s.sortOrder ?? idx,
        })),
      });
      await tx.siteInquiryType.createMany({
        data: dto.inquiryTypes.map((t, idx) => ({
          contactId: contact.id,
          name: t.name,
          sortOrder: t.sortOrder ?? idx,
        })),
      });

      const refreshed = await tx.siteContact.findUnique({
        where: { id: contact.id },
        include: {
          infos: { orderBy: { sortOrder: 'asc' } },
          offices: { orderBy: { sortOrder: 'asc' } },
          socialLinks: { orderBy: { sortOrder: 'asc' } },
          inquiryTypes: { orderBy: { sortOrder: 'asc' } },
        },
      });

      return this.toContactResponse(refreshed!);
    });
  }

  // ==================== Public: Footer ====================

  async getFooter() {
    const footer = await this.prisma.siteFooter.findUnique({
      where: { key: FOOTER_KEY },
      include: {
        columns: {
          orderBy: { sortOrder: 'asc' },
          include: { items: { orderBy: { sortOrder: 'asc' } } },
        },
        links: { orderBy: { sortOrder: 'asc' } },
      },
    });

    if (!footer) {
      const created = await this.createDefaultFooter();
      return this.toFooterResponse(created);
    }

    return this.toFooterResponse(footer);
  }

  async updateFooter(dto: UpdateSiteFooterDto) {
    return this.prisma.$transaction(async (tx) => {
      const footer = await tx.siteFooter.upsert({
        where: { key: FOOTER_KEY },
        create: {
          key: FOOTER_KEY,
          logoIcon: dto.logoIcon ?? null,
          logoText: dto.logoText,
          description: dto.description ?? null,
          phone: dto.phone ?? null,
          address: dto.address ?? null,
          email: dto.email ?? null,
          copyright: dto.copyright ?? null,
          icpNumber: dto.icpNumber ?? null,
          icpUrl: dto.icpUrl ?? null,
        } as any,
        update: {
          logoIcon: dto.logoIcon ?? null,
          logoText: dto.logoText,
          description: dto.description ?? null,
          phone: dto.phone ?? null,
          address: dto.address ?? null,
          email: dto.email ?? null,
          copyright: dto.copyright ?? null,
          icpNumber: dto.icpNumber ?? null,
          icpUrl: dto.icpUrl ?? null,
        } as any,
      });

      // 清理旧数据
      const columns = await tx.siteFooterColumn.findMany({
        where: { footerId: footer.id },
      });
      const columnIds = columns.map((c) => c.id);
      await tx.siteFooterColumnItem.deleteMany({
        where: { columnId: { in: columnIds } },
      });
      await tx.siteFooterColumn.deleteMany({ where: { footerId: footer.id } });
      await tx.siteFooterLink.deleteMany({ where: { footerId: footer.id } });

      const columnsToProcess = dto.columns || [];
      for (const [colIdx, col] of columnsToProcess.entries()) {
        const createdCol = await tx.siteFooterColumn.create({
          data: {
            footerId: footer.id,
            title: col.title,
            sortOrder: col.sortOrder ?? colIdx,
          },
        });

        await tx.siteFooterColumnItem.createMany({
          data: col.items.map((item, itemIdx) => ({
            columnId: createdCol.id,
            label: item.label,
            url: item.url,
            sortOrder: item.sortOrder ?? itemIdx,
          })),
        });
      }

      await tx.siteFooterLink.createMany({
        data: dto.links.map((link, linkIdx) => ({
          footerId: footer.id,
          label: link.label,
          url: link.url,
          sortOrder: link.sortOrder ?? linkIdx,
        })),
      });

      const refreshed = await tx.siteFooter.findUnique({
        where: { id: footer.id },
        include: {
          columns: {
            orderBy: { sortOrder: 'asc' },
            include: { items: { orderBy: { sortOrder: 'asc' } } },
          },
          links: { orderBy: { sortOrder: 'asc' } },
        },
      });

      return this.toFooterResponse(refreshed!);
    });
  }

  // ==================== Public: Home ====================

  async getHome() {
    const home = await this.prisma.siteHome.findUnique({
      where: { key: HOME_KEY },
      include: {
        stats: { orderBy: { sortOrder: 'asc' } },
        hotSearch: { orderBy: { sortOrder: 'asc' } },
      },
    });

    if (!home) {
      const created = await this.createDefaultHome();
      return this.toHomeResponse(created);
    }

    return this.toHomeResponse(home);
  }

  async updateHome(dto: UpdateSiteHomeDto) {
    return this.prisma.$transaction(async (tx) => {
      const home = await tx.siteHome.upsert({
        where: { key: HOME_KEY },
        create: {
          key: HOME_KEY,
          siteName: dto.siteName ?? 'ClinicalHub',
          logoUrl: dto.logoUrl ?? null,
          badge: dto.badge ?? '全国领先的临床试验服务平台',
          titleLine1: dto.titleLine1,
          titleLine2: dto.titleLine2,
          description: dto.description ?? null,
          backgroundImage: dto.backgroundImage ?? null,
          hotSearchTitle: dto.hotSearchTitle ?? '热门搜索：',
        },
        update: {
          siteName: dto.siteName ?? 'ClinicalHub',
          logoUrl: dto.logoUrl ?? null,
          badge: dto.badge ?? '全国领先的临床试验服务平台',
          titleLine1: dto.titleLine1,
          titleLine2: dto.titleLine2,
          description: dto.description ?? null,
          backgroundImage: dto.backgroundImage ?? null,
          hotSearchTitle: dto.hotSearchTitle ?? '热门搜索：',
        },
      });

      // 清理旧数据
      await tx.siteHomeStat.deleteMany({ where: { homeId: home.id } });
      await tx.siteHomeHotSearch.deleteMany({ where: { homeId: home.id } });

      // 创建新数据
      await tx.siteHomeStat.createMany({
        data: dto.stats.map((s, idx) => ({
          homeId: home.id,
          icon: s.icon ?? 'apartment',
          value: s.value,
          label: s.label,
          sortOrder: s.sortOrder ?? idx,
        })),
      });

      await tx.siteHomeHotSearch.createMany({
        data: dto.hotSearch.map((h, idx) => ({
          homeId: home.id,
          label: h.label,
          url: h.url ?? '/institution',
          sortOrder: h.sortOrder ?? idx,
        })),
      });

      const refreshed = await tx.siteHome.findUnique({
        where: { id: home.id },
        include: {
          stats: { orderBy: { sortOrder: 'asc' } },
          hotSearch: { orderBy: { sortOrder: 'asc' } },
        },
      });

      return this.toHomeResponse(refreshed!);
    });
  }

  // ==================== Public: Contact Message ====================

  async createContactMessage(dto: CreateContactMessageDto) {
    return this.prisma.contactMessage.create({
      data: {
        name: dto.name,
        company: dto.company ?? null,
        email: dto.email,
        phone: dto.phone ?? null,
        inquiryType: dto.inquiryType ?? null,
        message: dto.message,
      },
      select: {
        id: true,
        createdAt: true,
      },
    });
  }

  // ==================== Admin: Contact Message ====================

  async getContactMessage(id: string) {
    const msg = await this.prisma.contactMessage.findUnique({ where: { id } });
    if (!msg) throw new NotFoundException('留言不存在');
    
    // 如果留言状态是 NEW（新留言），则标记为 DONE（已读）
    if (msg.status === 'NEW') {
      const updated = await this.prisma.contactMessage.update({
        where: { id },
        data: { status: 'DONE' },
        select: {
          id: true,
          name: true,
          company: true,
          email: true,
          phone: true,
          inquiryType: true,
          message: true,
          status: true,
          remark: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      return updated;
    }
    
    // 返回完整的数据，确保所有字段都被包含
    return {
      id: msg.id,
      name: msg.name,
      company: msg.company,
      email: msg.email,
      phone: msg.phone,
      inquiryType: msg.inquiryType,
      message: msg.message,
      status: msg.status,
      remark: msg.remark,
      createdAt: msg.createdAt,
      updatedAt: msg.updatedAt,
    };
  }

  async listContactMessages(query: QueryContactMessageDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const where: Prisma.ContactMessageWhereInput = {};
    if (query.status) where.status = query.status as any;

    if (query.keyword) {
      const kw = query.keyword.trim();
      if (kw) {
        where.OR = [
          { name: { contains: kw } },
          { email: { contains: kw } },
          { company: { contains: kw } },
          { message: { contains: kw } },
        ];
      }
    }

    const [data, total] = await Promise.all([
      this.prisma.contactMessage.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.contactMessage.count({ where }),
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

  async updateContactMessage(id: string, dto: UpdateContactMessageDto) {
    const exists = await this.prisma.contactMessage.findUnique({
      where: { id },
    });
    if (!exists) throw new NotFoundException('留言不存在');

    return this.prisma.contactMessage.update({
      where: { id },
      data: {
        status: (dto.status as any) ?? undefined,
        remark: dto.remark ?? undefined,
      },
    });
  }

  // ==================== Helpers ====================

  private toAboutResponse(about: any) {
    return {
      heroTitle: about.heroTitle,
      heroDescription: about.heroDescription,
      missionTitle: about.missionTitle,
      missionContent1: about.missionContent1,
      missionContent2: about.missionContent2,
      milestonesTitle: about.milestonesTitle,
      teamTitle: about.teamTitle,
      stats: (about.stats ?? []).map((s: any) => ({
        label: s.label,
        value: s.value,
      })),
      values: (about.values ?? []).map((v: any) => ({
        icon: v.icon,
        title: v.title,
        description: v.description,
      })),
      team: (about.teamMembers ?? []).map((m: any) => ({
        name: m.name,
        role: m.role,
        description: m.description,
        image: m.imageUrl,
      })),
      milestones: (about.milestones ?? []).map((mm: any) => ({
        year: mm.year,
        event: mm.event,
      })),
    };
  }

  private toContactResponse(contact: any) {
    return {
      heroTitle: contact.heroTitle,
      heroDescription: contact.heroDescription,
      formTitle: contact.formTitle,
      infoTitle: contact.infoTitle,
      socialTitle: contact.socialTitle,
      officeTitle: contact.officeTitle,
      mapTitle: contact.mapTitle,
      contactInfo: (contact.infos ?? []).map((i: any) => ({
        icon: i.icon,
        title: i.title,
        content: i.content,
      })),
      offices: (contact.offices ?? []).map((o: any) => ({
        city: o.city,
        address: o.address,
        type: o.type,
      })),
      socialLinks: (contact.socialLinks ?? []).map((s: any) => ({
        platform: s.platform,
        icon: s.icon,
        url: s.url,
      })),
      inquiryTypes: (contact.inquiryTypes ?? []).map((t: any) => ({
        name: t.name,
      })),
    };
  }

  private toFooterResponse(footer: any) {
    return {
      logoIcon: footer.logoIcon,
      logoText: footer.logoText,
      description: footer.description,
      phone: footer.phone,
      address: footer.address,
      email: footer.email,
      copyright: footer.copyright,
      icpNumber: footer.icpNumber,
      icpUrl: footer.icpUrl,
      columns: (footer.columns ?? []).map((col: any) => ({
        title: col.title,
        items: (col.items ?? []).map((item: any) => ({
          label: item.label,
          url: item.url,
        })),
      })),
      links: (footer.links ?? []).map((link: any) => ({
        label: link.label,
        url: link.url,
      })),
    };
  }

  private toHomeResponse(home: any) {
    return {
      siteName: home.siteName,
      logoUrl: home.logoUrl,
      badge: home.badge,
      titleLine1: home.titleLine1,
      titleLine2: home.titleLine2,
      description: home.description,
      backgroundImage: home.backgroundImage,
      hotSearchTitle: home.hotSearchTitle,
      stats: (home.stats ?? []).map((s: any) => ({
        icon: s.icon,
        value: s.value,
        label: s.label,
      })),
      hotSearch: (home.hotSearch ?? []).map((h: any) => ({
        label: h.label,
        url: h.url,
      })),
    };
  }

  private async createDefaultAbout() {
    try {
      return await this.prisma.siteAbout.create({
        data: {
          key: ABOUT_KEY,
          heroTitle: '关于我们',
          heroDescription:
            'ClinicalHub 致力于打造临床试验全链条服务平台，通过数字化创新推动临床研究的高效发展，为新药研发保驾护航。',
          missionTitle: '我们的使命',
          missionContent1:
            '通过创新的技术和专业的服务，连接临床研究产业链上下游，提升临床试验效率，加速新药研发进程，让患者更早获得有效的治疗方案。',
          missionContent2:
            '我们相信，每一项成功的临床研究都是对人类健康的重要贡献。ClinicalHub 致力于成为值得信赖的临床研究合作伙伴，与行业同仁一起推动医药创新的发展。',
          milestonesTitle: '发展历程',
          teamTitle: '核心团队',
          stats: {
            create: [
              { label: '服务机构', value: '500+', sortOrder: 0 },
              { label: '临床项目', value: '2000+', sortOrder: 1 },
              { label: '专业团队', value: '100+', sortOrder: 2 },
              { label: '合作伙伴', value: '200+', sortOrder: 3 },
            ],
          },
          values: {
            create: [
              {
                icon: 'verified',
                title: '专业可靠',
                description: '深耕临床研究领域，提供专业、可靠的服务和解决方案。',
                sortOrder: 0,
              },
              {
                icon: 'handshake',
                title: '合作共赢',
                description: '与客户建立长期合作关系，共同推动临床研究的发展。',
                sortOrder: 1,
              },
              {
                icon: 'lightbulb',
                title: '创新驱动',
                description: '持续创新，采用先进技术提升临床研究效率和质量。',
                sortOrder: 2,
              },
              {
                icon: 'favorite',
                title: '以人为本',
                description: '始终将受试者安全和福祉放在首位，践行负责任的研究。',
                sortOrder: 3,
              },
            ],
          },
          teamMembers: {
            create: [
              {
                name: '张明博士',
                role: '创始人 & CEO',
                description: '20年临床研究经验，曾任跨国制药公司亚太区研发负责人',
                imageUrl: 'https://randomuser.me/api/portraits/men/1.jpg',
                sortOrder: 0,
              },
              {
                name: '李华',
                role: '首席运营官',
                description: '15年医药行业管理经验，专注于临床运营和质量管理',
                imageUrl: 'https://randomuser.me/api/portraits/women/2.jpg',
                sortOrder: 1,
              },
              {
                name: '王强博士',
                role: '首席科学官',
                description: '资深临床研究专家，在新药研发领域发表论文50余篇',
                imageUrl: 'https://randomuser.me/api/portraits/men/3.jpg',
                sortOrder: 2,
              },
              {
                name: '陈静',
                role: '首席技术官',
                description: '10年医疗科技从业经验，专注于数字化临床解决方案',
                imageUrl: 'https://randomuser.me/api/portraits/women/4.jpg',
                sortOrder: 3,
              },
            ],
          },
          milestones: {
            create: [
              {
                year: '2018',
                event: '公司成立，开始临床试验信息服务',
                sortOrder: 0,
              },
              {
                year: '2019',
                event: '完成 A 轮融资，拓展 CRO 服务业务',
                sortOrder: 1,
              },
              { year: '2020', event: '推出数字化临床管理平台', sortOrder: 2 },
              { year: '2021', event: '服务机构突破 300 家', sortOrder: 3 },
              {
                year: '2022',
                event: '完成 B 轮融资，国际化布局启动',
                sortOrder: 4,
              },
              { year: '2023', event: '年度服务项目突破 1000 个', sortOrder: 5 },
            ],
          },
        },
        include: {
          stats: { orderBy: { sortOrder: 'asc' } },
          values: { orderBy: { sortOrder: 'asc' } },
          teamMembers: { orderBy: { sortOrder: 'asc' } },
          milestones: { orderBy: { sortOrder: 'asc' } },
        },
      });
    } catch (e) {
      // 并发首次访问时，可能同时创建默认记录，后者会触发唯一键冲突
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const existing = await this.prisma.siteAbout.findUnique({
          where: { key: ABOUT_KEY },
          include: {
            stats: { orderBy: { sortOrder: 'asc' } },
            values: { orderBy: { sortOrder: 'asc' } },
            teamMembers: { orderBy: { sortOrder: 'asc' } },
            milestones: { orderBy: { sortOrder: 'asc' } },
          },
        });
        if (existing) return existing;
      }
      throw e;
    }
  }

  private async createDefaultContact() {
    try {
      return await this.prisma.siteContact.create({
        data: {
          key: CONTACT_KEY,
          heroTitle: '联系我们',
          heroDescription: '我们期待与您建立合作，请随时与我们取得联系',
          formTitle: '发送消息',
          infoTitle: '联系方式',
          socialTitle: '关注我们',
          officeTitle: '办公地点',
          mapTitle: '地图加载区域',
          infos: {
            create: [
              {
                icon: 'location_on',
                title: '公司地址',
                content: '北京市朝阳区建国路88号SOHO现代城A座18层',
                sortOrder: 0,
              },
              {
                icon: 'mail',
                title: '电子邮箱',
                content: 'contact@clinicalhub.com',
                sortOrder: 1,
              },
              {
                icon: 'call',
                title: '联系电话',
                content: '+86 10 1234 5678',
                sortOrder: 2,
              },
              {
                icon: 'schedule',
                title: '工作时间',
                content: '周一至周五 9:00 - 18:00',
                sortOrder: 3,
              },
            ],
          },
          offices: {
            create: [
              {
                city: '北京',
                address: '朝阳区建国路88号SOHO现代城A座18层',
                type: '总部',
                sortOrder: 0,
              },
              {
                city: '上海',
                address: '浦东新区陆家嘴环路1000号恒生银行大厦25层',
                type: '分公司',
                sortOrder: 1,
              },
              {
                city: '广州',
                address: '天河区珠江新城花城大道68号环球都会广场12层',
                type: '分公司',
                sortOrder: 2,
              },
              {
                city: '成都',
                address: '高新区天府大道北段1700号环球中心W3座15层',
                type: '办事处',
                sortOrder: 3,
              },
            ],
          },
          socialLinks: {
            create: [
              { platform: 'chat', icon: 'chat', url: '#', sortOrder: 0 },
              {
                platform: 'video',
                icon: 'smart_display',
                url: '#',
                sortOrder: 1,
              },
              { platform: 'website', icon: 'language', url: '#', sortOrder: 2 },
            ],
          },
          inquiryTypes: {
            create: [
              { name: 'CRO 服务咨询', sortOrder: 0 },
              { name: '法规事务咨询', sortOrder: 1 },
              { name: '战略咨询', sortOrder: 2 },
              { name: '技术合作', sortOrder: 3 },
              { name: '商务合作', sortOrder: 4 },
              { name: '其他', sortOrder: 5 },
            ],
          },
        },
        include: {
          infos: { orderBy: { sortOrder: 'asc' } },
          offices: { orderBy: { sortOrder: 'asc' } },
          socialLinks: { orderBy: { sortOrder: 'asc' } },
          inquiryTypes: { orderBy: { sortOrder: 'asc' } },
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const existing = await this.prisma.siteContact.findUnique({
          where: { key: CONTACT_KEY },
          include: {
            infos: { orderBy: { sortOrder: 'asc' } },
            offices: { orderBy: { sortOrder: 'asc' } },
            socialLinks: { orderBy: { sortOrder: 'asc' } },
            inquiryTypes: { orderBy: { sortOrder: 'asc' } },
          },
        });
        if (existing) return existing;
      }
      throw e;
    }
  }

  private async createDefaultFooter() {
    try {
      return await this.prisma.siteFooter.create({
        data: {
          key: FOOTER_KEY,
          logoIcon: 'local_hospital',
          logoText: 'ClinicHub',
          description: '致力于为临床试验提供全链条服务，连接医疗资源与创新需求。',
          phone: null,
          address: null,
          email: null,
          copyright: '© 2025 ClinicHub Platform. All rights reserved.',
          columns: {
            create: [
              {
                title: '平台服务',
                sortOrder: 0,
                items: {
                  create: [
                    { label: '机构查询', url: '/institution', sortOrder: 0 },
                    { label: '项目信息', url: '/project', sortOrder: 1 },
                    { label: '项目咨询', url: '/services/submit', sortOrder: 2 },
                    { label: '战略规划', url: '/services', sortOrder: 3 },
                  ],
                },
              },
              {
                title: '资源中心',
                sortOrder: 1,
                items: {
                  create: [
                    { label: '行业资讯', url: '/news', sortOrder: 0 },
                    { label: '政策法规', url: '/news', sortOrder: 1 },
                    { label: '学习中心', url: '/news', sortOrder: 2 },
                    { label: '帮助文档', url: '/about', sortOrder: 3 },
                  ],
                },
              },
              {
                title: '关于我们',
                sortOrder: 2,
                items: {
                  create: [
                    { label: '公司介绍', url: '/about', sortOrder: 0 },
                    { label: '联系我们', url: '/contact', sortOrder: 1 },
                    { label: '加入我们', url: '/contact', sortOrder: 2 },
                    { label: '合作伙伴', url: '/about', sortOrder: 3 },
                  ],
                },
              },
            ],
          },
          links: {
            create: [
              { label: '隐私政策', url: '/privacy', sortOrder: 0 },
              { label: '服务条款', url: '/terms', sortOrder: 1 },
              { label: '网站地图', url: '/about', sortOrder: 2 },
            ],
          },
        } as any,
        include: {
          columns: {
            orderBy: { sortOrder: 'asc' },
            include: { items: { orderBy: { sortOrder: 'asc' } } },
          },
          links: { orderBy: { sortOrder: 'asc' } },
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const existing = await this.prisma.siteFooter.findUnique({
          where: { key: FOOTER_KEY },
          include: {
            columns: {
              orderBy: { sortOrder: 'asc' },
              include: { items: { orderBy: { sortOrder: 'asc' } } },
            },
            links: { orderBy: { sortOrder: 'asc' } },
          },
        });
        if (existing) return existing;
      }
      throw e;
    }
  }

  private async createDefaultHome() {
    try {
      return await this.prisma.siteHome.create({
        data: {
          key: HOME_KEY,
          siteName: 'ClinicalHub',
          logoUrl: null,
          badge: '全国领先的临床试验服务平台',
          titleLine1: '连接机构资源',
          titleLine2: '推动医药创新',
          description:
            '整合优质医疗机构资源，提供从策略规划到执行落地的全方位临床试验服务',
          backgroundImage: '/container.png',
          hotSearchTitle: '热门搜索：',
          stats: {
            create: [
              {
                icon: 'apartment',
                value: '500+',
                label: '合作机构',
                sortOrder: 0,
              },
              {
                icon: 'description',
                value: '2000+',
                label: '临床试验项目',
                sortOrder: 1,
              },
              { icon: 'group', value: '10000+', label: '注册用户', sortOrder: 2 },
              {
                icon: 'monitoring',
                value: '95%',
                label: '项目成功率',
                sortOrder: 3,
              },
            ],
          },
          hotSearch: {
            create: [
              { label: '北京协和医院', url: '/institution', sortOrder: 0 },
              { label: '肿瘤临床试验', url: '/institution', sortOrder: 1 },
              { label: 'GCP机构', url: '/institution', sortOrder: 2 },
              { label: '三甲医院', url: '/institution', sortOrder: 3 },
            ],
          },
        },
        include: {
          stats: { orderBy: { sortOrder: 'asc' } },
          hotSearch: { orderBy: { sortOrder: 'asc' } },
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const existing = await this.prisma.siteHome.findUnique({
          where: { key: HOME_KEY },
          include: {
            stats: { orderBy: { sortOrder: 'asc' } },
            hotSearch: { orderBy: { sortOrder: 'asc' } },
          },
        });
        if (existing) return existing;
      }
      throw e;
    }
  }

  // ==================== Public: Meta ====================

  async getMeta() {
    const meta = await this.prisma.siteMeta.findUnique({
      where: { key: META_KEY },
    });

    if (!meta) {
      const created = await this.createDefaultMeta();
      return this.toMetaResponse(created);
    }

    return this.toMetaResponse(meta);
  }

  async updateMeta(dto: UpdateSiteMetaDto) {
    const meta = await this.prisma.siteMeta.upsert({
      where: { key: META_KEY },
      create: {
        key: META_KEY,
        title: dto.title ?? '临床试验全链条服务平台',
        description: dto.description ?? null,
        keywords: dto.keywords ?? null,
        author: dto.author ?? null,
        faviconUrl: dto.faviconUrl ?? null,
        ogTitle: dto.ogTitle ?? null,
        ogDescription: dto.ogDescription ?? null,
        ogImage: dto.ogImage ?? null,
        ogType: dto.ogType ?? 'website',
        ogSiteName: dto.ogSiteName ?? null,
        twitterCard: dto.twitterCard ?? 'summary_large_image',
        twitterTitle: dto.twitterTitle ?? null,
        twitterDescription: dto.twitterDescription ?? null,
        twitterImage: dto.twitterImage ?? null,
        canonicalUrl: dto.canonicalUrl ?? null,
        robots: dto.robots ?? 'index,follow',
        viewport: dto.viewport ?? 'width=device-width, initial-scale=1',
      },
      update: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.keywords !== undefined && { keywords: dto.keywords }),
        ...(dto.author !== undefined && { author: dto.author }),
        ...(dto.faviconUrl !== undefined && { faviconUrl: dto.faviconUrl }),
        ...(dto.ogTitle !== undefined && { ogTitle: dto.ogTitle }),
        ...(dto.ogDescription !== undefined && {
          ogDescription: dto.ogDescription,
        }),
        ...(dto.ogImage !== undefined && { ogImage: dto.ogImage }),
        ...(dto.ogType !== undefined && { ogType: dto.ogType }),
        ...(dto.ogSiteName !== undefined && { ogSiteName: dto.ogSiteName }),
        ...(dto.twitterCard !== undefined && { twitterCard: dto.twitterCard }),
        ...(dto.twitterTitle !== undefined && {
          twitterTitle: dto.twitterTitle,
        }),
        ...(dto.twitterDescription !== undefined && {
          twitterDescription: dto.twitterDescription,
        }),
        ...(dto.twitterImage !== undefined && {
          twitterImage: dto.twitterImage,
        }),
        ...(dto.canonicalUrl !== undefined && {
          canonicalUrl: dto.canonicalUrl,
        }),
        ...(dto.robots !== undefined && { robots: dto.robots }),
        ...(dto.viewport !== undefined && { viewport: dto.viewport }),
      },
    });

    return this.toMetaResponse(meta);
  }

  private toMetaResponse(meta: any) {
    return {
      title: meta.title,
      description: meta.description,
      keywords: meta.keywords,
      author: meta.author,
      faviconUrl: meta.faviconUrl,
      ogTitle: meta.ogTitle,
      ogDescription: meta.ogDescription,
      ogImage: meta.ogImage,
      ogType: meta.ogType,
      ogSiteName: meta.ogSiteName,
      twitterCard: meta.twitterCard,
      twitterTitle: meta.twitterTitle,
      twitterDescription: meta.twitterDescription,
      twitterImage: meta.twitterImage,
      canonicalUrl: meta.canonicalUrl,
      robots: meta.robots,
      viewport: meta.viewport,
    };
  }

  private async createDefaultMeta() {
    try {
      return await this.prisma.siteMeta.create({
        data: {
          key: META_KEY,
          title: '临床试验全链条服务平台',
          description:
            '整合优质医疗机构资源，提供从策略规划到执行落地的全方位临床试验服务',
          keywords: '临床试验,临床研究,GCP机构,药物研发,医疗平台',
          author: 'ClinicalHub',
          ogType: 'website',
          twitterCard: 'summary_large_image',
          robots: 'index,follow',
          viewport: 'width=device-width, initial-scale=1',
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const existing = await this.prisma.siteMeta.findUnique({
          where: { key: META_KEY },
        });
        if (existing) return existing;
      }
      throw e;
    }
  }

  // ==================== Admin: Service ====================

  async getService() {
    const service = await this.prisma.siteService.findUnique({
      where: { key: SERVICE_KEY },
    });

    if (!service) {
      const created = await this.createDefaultService();
      return { content: created.content || '' };
    }

    return { content: service.content || '' };
  }

  async updateService(dto: UpdateSiteServiceDto) {
    const service = await this.prisma.siteService.upsert({
      where: { key: SERVICE_KEY },
      create: {
        key: SERVICE_KEY,
        content: dto.content ?? null,
      },
      update: {
        content: dto.content ?? null,
      },
    });

    return { content: service.content || '' };
  }

  private async createDefaultService() {
    try {
      return await this.prisma.siteService.create({
        data: {
          key: SERVICE_KEY,
          content: null,
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const existing = await this.prisma.siteService.findUnique({
          where: { key: SERVICE_KEY },
        });
        if (existing) return existing;
      }
      throw e;
    }
  }

  // ==================== Admin: Terms ====================

  async getTerms() {
    const terms = await this.prisma.siteTerms.findUnique({
      where: { key: TERMS_KEY },
    });

    if (!terms) {
      const created = await this.createDefaultTerms();
      return { content: created.content || '' };
    }

    return { content: terms.content || '' };
  }

  async updateTerms(dto: UpdateSiteTermsDto) {
    const terms = await this.prisma.siteTerms.upsert({
      where: { key: TERMS_KEY },
      create: {
        key: TERMS_KEY,
        content: dto.content ?? null,
      },
      update: {
        content: dto.content ?? null,
      },
    });

    return { content: terms.content || '' };
  }

  async deleteTerms() {
    try {
      await this.prisma.siteTerms.delete({ where: { key: TERMS_KEY } });
    } catch (e) {
      // 不存在则忽略（幂等删除）
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
        return { message: '服务条款不存在' };
      }
      throw e;
    }

    return { message: '服务条款删除成功' };
  }

  private async createDefaultTerms() {
    try {
      return await this.prisma.siteTerms.create({
        data: {
          key: TERMS_KEY,
          content: null,
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const existing = await this.prisma.siteTerms.findUnique({
          where: { key: TERMS_KEY },
        });
        if (existing) return existing;
      }
      throw e;
    }
  }

  // ==================== Admin: Privacy ====================

  async getPrivacy() {
    const privacy = await this.prisma.sitePrivacy.findUnique({
      where: { key: PRIVACY_KEY },
    });

    if (!privacy) {
      const created = await this.createDefaultPrivacy();
      return { content: created.content || '' };
    }

    return { content: privacy.content || '' };
  }

  async updatePrivacy(dto: UpdateSitePrivacyDto) {
    const privacy = await this.prisma.sitePrivacy.upsert({
      where: { key: PRIVACY_KEY },
      create: {
        key: PRIVACY_KEY,
        content: dto.content ?? null,
      },
      update: {
        content: dto.content ?? null,
      },
    });

    return { content: privacy.content || '' };
  }

  async deletePrivacy() {
    try {
      await this.prisma.sitePrivacy.delete({ where: { key: PRIVACY_KEY } });
    } catch (e) {
      // 不存在则忽略（幂等删除）
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
        return { message: '隐私政策不存在' };
      }
      throw e;
    }

    return { message: '隐私政策删除成功' };
  }

  private async createDefaultPrivacy() {
    try {
      return await this.prisma.sitePrivacy.create({
        data: {
          key: PRIVACY_KEY,
          content: null,
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const existing = await this.prisma.sitePrivacy.findUnique({
          where: { key: PRIVACY_KEY },
        });
        if (existing) return existing;
      }
      throw e;
    }
  }

  // ==================== Admin: Project ====================

  private readonly PROJECT_KEY = 'default';

  async getProject() {
    const project = await this.prisma.siteProject.findUnique({
      where: { key: this.PROJECT_KEY },
    });

    if (!project) {
      const created = await this.createDefaultProject();
      return {
        title: created.title || '临床研究项目信息平台',
        subtitle: created.subtitle || '智能匹配 · 高效对接 · 全程追踪',
        backgroundImage: created.backgroundImage || null,
        activeProjects: created.activeProjects || 0,
        preparingProjects: created.preparingProjects || 0,
        partnerInstitutions: created.partnerInstitutions || 0,
        successRate: created.successRate || '89%',
      };
    }

    return {
      title: project.title || '临床研究项目信息平台',
      subtitle: project.subtitle || '智能匹配 · 高效对接 · 全程追踪',
      backgroundImage: project.backgroundImage || null,
      activeProjects: project.activeProjects || 0,
      preparingProjects: project.preparingProjects || 0,
      partnerInstitutions: project.partnerInstitutions || 0,
      successRate: project.successRate || '89%',
    };
  }

  async updateProject(dto: UpdateSiteProjectDto) {
    const project = await this.prisma.siteProject.upsert({
      where: { key: this.PROJECT_KEY },
      create: {
        key: this.PROJECT_KEY,
        title: dto.title ?? '临床研究项目信息平台',
        subtitle: dto.subtitle ?? '智能匹配 · 高效对接 · 全程追踪',
        backgroundImage: dto.backgroundImage ?? null,
        activeProjects: dto.activeProjects ?? 0,
        preparingProjects: dto.preparingProjects ?? 0,
        partnerInstitutions: dto.partnerInstitutions ?? 0,
        successRate: dto.successRate ?? '89%',
      },
      update: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.subtitle !== undefined && { subtitle: dto.subtitle }),
        ...(dto.backgroundImage !== undefined && { backgroundImage: dto.backgroundImage }),
        ...(dto.activeProjects !== undefined && { activeProjects: dto.activeProjects }),
        ...(dto.preparingProjects !== undefined && { preparingProjects: dto.preparingProjects }),
        ...(dto.partnerInstitutions !== undefined && { partnerInstitutions: dto.partnerInstitutions }),
        ...(dto.successRate !== undefined && { successRate: dto.successRate }),
      },
    });

    return {
      title: project.title || '临床研究项目信息平台',
      subtitle: project.subtitle || '智能匹配 · 高效对接 · 全程追踪',
      backgroundImage: project.backgroundImage || null,
      activeProjects: project.activeProjects || 0,
      preparingProjects: project.preparingProjects || 0,
      partnerInstitutions: project.partnerInstitutions || 0,
      successRate: project.successRate || '89%',
    };
  }

  private async createDefaultProject() {
    try {
      return await this.prisma.siteProject.create({
        data: {
          key: this.PROJECT_KEY,
          title: '临床研究项目信息平台',
          subtitle: '智能匹配 · 高效对接 · 全程追踪',
          backgroundImage: null,
          activeProjects: 0,
          preparingProjects: 0,
          partnerInstitutions: 0,
          successRate: '89%',
        },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const existing = await this.prisma.siteProject.findUnique({
          where: { key: this.PROJECT_KEY },
        });
        if (existing) return existing;
      }
      throw e;
    }
  }
}
