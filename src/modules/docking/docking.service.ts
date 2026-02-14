import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { EmailService } from '../email/email.service';
import type { InstitutionExtraJson } from '../institutions/institution-extra-json.type';

@Injectable()
export class DockingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailService: EmailService,
  ) {}

  /**
   * 医疗机构认领对接项目
   * 1. 获取对接记录和机构信息
   * 2. 获取机构资质信息
   * 3. 生成含资质的对接邮件发送给企业端
   * 4. 更新对接记录状态
   */
  async claimDockingProject(recordId: string, token?: string) {
    // 1. 尝试获取对接记录，如果不存在则自动创建
    let dockingRecord = await (this.prisma as any).dockingRecord.findUnique({
      where: { id: recordId },
      include: {
        project: {
          select: {
            id: true,
            title: true,
            contactEmail: true,
            contactName: true,
            contactPhone: true,
            contactCompanyName: true,
            contactPosition: true,
            sponsorId: true,
          },
        },
      },
    });

    // 如果对接记录不存在，尝试从 recordId 解析项目ID和用户ID，自动创建对接记录
    if (!dockingRecord) {
      // 解析 recordId 格式: projectId::userId::timestamp::random (使用 :: 作为分隔符)
      const parts = recordId.split('::');
      if (parts.length >= 2) {
        const projectId = parts[0];
        const userId = parts[1];
        
        // 验证项目是否存在
        const project = await this.prisma.project.findUnique({
          where: { id: projectId },
          select: {
            id: true,
            title: true,
            contactEmail: true,
            contactName: true,
            contactPhone: true,
            contactCompanyName: true,
            contactPosition: true,
            sponsorId: true,
          },
        });

        if (!project) {
          throw new NotFoundException('项目不存在');
        }

        // 获取用户信息
        const user = await this.prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            email: true,
            name: true,
            phone: true,
            userType: true,
          },
        });

        if (!user) {
          throw new NotFoundException('用户不存在');
        }

        // 获取用户的机构ID（如果用户是医疗机构用户）
        let institutionId: string | null = null;
        if (user.userType === 'MEDICAL_INSTITUTION') {
          const institution = await this.prisma.institution.findFirst({
            where: { userId },
            select: { id: true },
          });
          institutionId = institution?.id || null;
        }
        // 其他用户类型（个人、CRO、SMO、申办方）不需要机构ID，允许申请对接

        // 创建对接记录
        dockingRecord = await (this.prisma as any).dockingRecord.create({
          data: {
            id: recordId, // 使用前端生成的ID
            projectId: project.id,
            sponsorId: project.sponsorId || '',
            researcherId: userId,
            institutionId: institutionId, // 此时 institutionId 已确保不为空
            status: 'PENDING',
            title: `项目对接：${project.title}`,
            description: `医疗机构申请参与项目：${project.title}`,
            contactName: user.name || '项目申请者',
            contactPhone: user.phone || null,
            contactEmail: user.email,
          },
          include: {
            project: {
              select: {
                id: true,
                title: true,
                contactEmail: true,
                contactName: true,
                contactPhone: true,
                contactCompanyName: true,
                contactPosition: true,
                sponsorId: true,
              },
            },
          },
        });
      } else {
        throw new NotFoundException('对接记录不存在且无法自动创建');
      }
    }

    // 验证 token（如果提供）
    if (token) {
      if (!dockingRecord.claimToken || dockingRecord.claimToken !== token) {
        throw new BadRequestException('认领链接无效或已过期');
      }
    }

    if (!dockingRecord.project) {
      throw new NotFoundException('关联的项目不存在');
    }

    // 获取用户信息（优先使用 researcherId，如果没有则从 recordId 解析）
    let claimUserId = dockingRecord.researcherId;
    if (!claimUserId) {
      // 从 recordId 解析用户ID（格式: projectId::userId::timestamp::random）
      const parts = recordId.split('::');
      if (parts.length >= 2) {
        claimUserId = parts[1];
      }
    }

    if (!claimUserId) {
      throw new BadRequestException('无法确定认领用户');
    }

    // 获取用户信息
    const user = await this.prisma.user.findUnique({
      where: { id: claimUserId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        userType: true,
        companyInfo: {
          select: {
            companyName: true,
            contactPhone: true,
            contactEmail: true,
            contactName: true,
          },
        },
        croInfo: {
          select: {
            organizationName: true,
            clinicalStages: true,
            projectRecords: true,
            therapeuticAreas: true,
          },
        },
        smoInfo: {
          select: {
            organizationName: true,
            serviceScope: true,
            serviceRegions: true,
            cooperativeInstitutions: true,
            teamSize: true,
            professionalBackground: true,
            caseRecords: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    // 获取机构信息（仅当用户是医疗机构用户时）
    let institution: any = null;
    if (user.userType === 'MEDICAL_INSTITUTION' && dockingRecord.institutionId) {
      institution = await this.prisma.institution.findUnique({
        where: { id: dockingRecord.institutionId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          level: true,
          region: true,
          city: true,
          description: true,
          drugFiling: true,
          deviceFiling: true,
          extra: true,
          userId: true,
        },
      });

      if (!institution) {
        throw new NotFoundException('关联的医疗机构不存在');
      }
    }

    if (!dockingRecord.projectId) {
      throw new BadRequestException('对接记录未关联项目');
    }

    // 生成认领消息
    const claimMessage = institution
      ? `通过对接认领项目。机构：${institution.name}，对接记录ID：${recordId}`
      : `通过对接认领项目。用户：${user.name}，对接记录ID：${recordId}`;

    // 使用 upsert 避免重复创建（如果已存在则更新）
    const projectClaim = await this.prisma.projectClaim.upsert({
      where: {
        projectId_userId: {
          projectId: dockingRecord.projectId,
          userId: claimUserId,
        },
      },
      create: {
        projectId: dockingRecord.projectId,
        userId: claimUserId,
        status: 'PENDING', // 待审核状态
        message: claimMessage,
      },
      update: {
        // 如果已存在，更新状态为待审核并更新消息
        status: 'PENDING',
        message: claimMessage,
      },
    });

    console.log('项目认领记录创建/更新成功:', {
      id: projectClaim.id,
      projectId: projectClaim.projectId,
      userId: projectClaim.userId,
      status: projectClaim.status,
    });

    // 更新对接记录状态为 CONTACTING（对接中），并使 claimToken 失效
    await (this.prisma as any).dockingRecord.update({
      where: { id: recordId },
      data: {
        status: 'CONTACTING',
        claimToken: null, // 使 token 失效
        remark: dockingRecord.remark
          ? `${dockingRecord.remark}\n[系统] 用户已认领项目，已创建项目认领申请`
          : '[系统] 用户已认领项目，已创建项目认领申请',
      },
    });

    // 自动发送对接邮件至申请方企业端
    let emailSent = false;
    let emailError: string | null = null;
    let emailRecordId: string | null = null;

    try {
      // 根据用户类型选择对应的邮件模板类型
      const templateTypeMap: Record<string, string> = {
        SINGLE: 'SINGLE_CLAIM',
        MEDICAL_INSTITUTION: 'INSTITUTION_CLAIM',
        CRO: 'CRO_CLAIM',
        SMO: 'SMO_CLAIM',
        ENTERPRISE: 'SPONSOR_CLAIM',
      };
      const templateType = templateTypeMap[user.userType] || 'SINGLE_CLAIM';

      // 解析机构资质信息（仅医疗机构用户）
      let qualifications: Array<{ name: string; url: string }> = [];
      if (institution?.extra) {
        try {
          const extraJson = JSON.parse(institution.extra) as InstitutionExtraJson;
          if (Array.isArray(extraJson.qualifications)) {
            qualifications = extraJson.qualifications
              .filter((q: any) => q && typeof q === 'object' && q.name && q.url)
              .map((q: any) => ({
                name: String(q.name || '资质证明'),
                url: String(q.url || ''),
              }));
          }
        } catch (error) {
          console.warn('解析机构资质信息失败:', error);
        }
      }

      // 生成邮件内容（根据用户类型选择对应的模板）
      // 当模板类型是企业认领(SPONSOR_CLAIM)且用户类型是企业(ENTERPRISE)时，使用申请人的企业信息
      const isEnterpriseClaim = templateType === 'SPONSOR_CLAIM' && user.userType === 'ENTERPRISE';
      
      // 申办方企业名称（项目发起者）
      const sponsorCompanyName = dockingRecord.project.contactCompanyName || '';
      // 认领企业名称（当前登录用户的企业）
      const claimantCompanyName = isEnterpriseClaim 
        ? (user.companyInfo?.companyName || '') 
        : '';
      
      // 申办方联系方式（项目发起者）
      const sponsorCompanyContact = dockingRecord.project.contactName || '';
      const sponsorCompanyEmail = dockingRecord.project.contactEmail || '';
      const sponsorCompanyPhone = dockingRecord.project.contactPhone || '';
      
      // 认领企业联系方式（当前登录用户的企业）
      const claimantCompanyContact = isEnterpriseClaim 
        ? (user.companyInfo?.contactName || user.name || '') 
        : (dockingRecord.contactName || user.name || '');
      const claimantCompanyEmail = isEnterpriseClaim 
        ? (user.companyInfo?.contactEmail || user.email || '') 
        : (dockingRecord.contactEmail || user.email || '');
      const claimantCompanyPhone = isEnterpriseClaim 
        ? (user.companyInfo?.contactPhone || user.phone || '') 
        : (dockingRecord.contactPhone || user.phone || '');
      
      const { subject: emailSubject, content: emailContent } = await this.generateClaimEmail({
        userType: user.userType,
        templateType,
        projectTitle: dockingRecord.project.title,
        // companyName 保持为申办方名称（向后兼容）
        companyName: sponsorCompanyName,
        // 新增：申办方企业名称（项目发起者）
        sponsorCompanyName: sponsorCompanyName,
        // 新增：认领企业名称（当前登录用户的企业）
        claimantCompanyName: claimantCompanyName,
        userName: user.name || '',
        userEmail: user.email || '',
        userPhone: user.phone || '',
        userCompany: user.companyInfo?.companyName || user.croInfo?.organizationName || user.smoInfo?.organizationName || '',
        institutionName: institution?.name || '',
        institutionLevel: institution?.level || '',
        institutionRegion: institution?.region || '',
        institutionCity: institution?.city || '',
        institutionAddress: institution?.address || '',
        institutionDescription: institution?.description || '',
        institutionPhone: institution?.phone || '',
        institutionEmail: institution?.email || '',
        drugFiling: institution?.drugFiling || '',
        deviceFiling: institution?.deviceFiling || '',
        qualifications,
        contactName: claimantCompanyContact,
        contactPhone: claimantCompanyPhone,
        contactEmail: claimantCompanyEmail,
        // 申办方联系方式（项目发起者）- 保持向后兼容
        companyPhone: sponsorCompanyPhone,
        companyEmail: sponsorCompanyEmail,
        companyContact: sponsorCompanyContact,
        // 新增：认领企业联系方式（当前登录用户的企业）
        claimantCompanyContact: claimantCompanyContact,
        claimantCompanyEmail: claimantCompanyEmail,
        claimantCompanyPhone: claimantCompanyPhone,
        // CRO机构相关信息
        clinicalStages: user.croInfo?.clinicalStages || '',
        therapeuticAreas: user.croInfo?.therapeuticAreas || '',
        projectRecords: user.croInfo?.projectRecords || '',
        // SMO机构相关信息
        serviceScope: user.smoInfo?.serviceScope || '',
        serviceRegions: user.smoInfo?.serviceRegions || '',
        cooperativeInstitutions: user.smoInfo?.cooperativeInstitutions || '',
        teamSize: user.smoInfo?.teamSize || '',
        professionalBackground: user.smoInfo?.professionalBackground || '',
        caseRecords: user.smoInfo?.caseRecords || '',
      });
      const companyEmail = dockingRecord.project.contactEmail;

      if (companyEmail) {
        // 先创建邮件记录（状态为 PENDING）
        const dockingEmail = await this.prisma.dockingEmail.create({
          data: {
            dockingRecordId: recordId,
            templateType: templateType as any,
            subject: emailSubject,
            content: emailContent,
            recipients: companyEmail,
            status: 'PENDING',
          },
        });
        emailRecordId = dockingEmail.id;

        try {
          // 发送邮件给企业端
          await this.emailService.sendGenericEmail({
            to: companyEmail,
            subject: emailSubject,
            html: emailContent,
          });

          // 更新邮件记录状态为成功
          await this.prisma.dockingEmail.update({
            where: { id: dockingEmail.id },
            data: {
              status: 'SENT',
              sentAt: new Date(),
            },
          });

          emailSent = true;
          console.log('✅ 已自动发送含资质的对接邮件至企业端:', companyEmail);
        } catch (emailError) {
          // 邮件发送失败，更新记录状态为 FAILED 并记录错误信息
          const errorMessage = emailError instanceof Error ? emailError.message : String(emailError);
          emailError = errorMessage;
          
          // 构建详细的错误信息，包含项目信息和邮箱地址
          const detailedErrorMsg = `邮件发送失败 - 收件人: ${companyEmail}, 项目: ${dockingRecord.project.title}, 错误: ${errorMessage}`;
          
          await this.prisma.dockingEmail.update({
            where: { id: dockingEmail.id },
            data: {
              status: 'FAILED',
              errorMsg: detailedErrorMsg,
            },
          });

          console.error('❌ 发送对接邮件失败:', {
            email: companyEmail,
            projectTitle: dockingRecord.project.title,
            recordId,
            error: errorMessage,
          });
          
          // 邮件发送失败不影响认领流程，只记录错误
          // 管理员可以在后台查看失败记录并联系项目方更新正确的邮箱地址
        }
      } else {
        emailError = '企业端邮箱为空，无法发送邮件';
        console.warn('⚠️ 企业端邮箱为空，跳过邮件发送。项目ID:', dockingRecord.project.id);
      }
    } catch (error) {
      // 邮件处理过程中的其他错误（如解析资质、生成邮件内容等）
      const errorMessage = error instanceof Error ? error.message : String(error);
      emailError = `处理邮件时发生错误: ${errorMessage}`;
      console.error('❌ 处理对接邮件时发生错误:', error);
      // 不影响认领流程
    }

    return {
      recordId,
      projectTitle: dockingRecord.project.title,
      userName: user.name,
      institutionName: institution?.name || null,
      projectClaimId: projectClaim.id,
      emailSent, // 邮件是否成功发送
      emailError, // 邮件发送错误信息（如果有）
      emailRecordId, // 邮件记录ID（用于后台查看）
    };
  }

  /**
   * 验证认领 token
   */
  async verifyClaimToken(recordId: string, token: string) {
    const dockingRecord = await (this.prisma as any).dockingRecord.findUnique({
      where: { id: recordId },
      select: {
        id: true,
        status: true,
        claimToken: true,
        project: {
          select: {
            title: true,
            id: true,
          },
        },
        institutionId: true,
        researcherId: true,
      },
    });

    if (!dockingRecord) {
      throw new NotFoundException('对接记录不存在');
    }

    // 验证 token
    if (!dockingRecord.claimToken || dockingRecord.claimToken !== token) {
      throw new BadRequestException('认领链接无效或已过期');
    }

    // 如果状态是 CONTACTING、NEGOTIATING 或 CONTRACTED，则认为已认领
    const isClaimed = ['CONTACTING', 'NEGOTIATING', 'CONTRACTED'].includes(dockingRecord.status);

    // 根据认领状态生成相应的消息
    let message = '';
    if (isClaimed) {
      const statusMap: Record<string, string> = {
        CONTACTING: '项目已认领，正在对接中',
        NEGOTIATING: '项目已认领，正在协商中',
        CONTRACTED: '项目已认领，已签约',
      };
      message = statusMap[dockingRecord.status] || '项目已认领';
    } else {
      message = '验证成功，可以认领项目';
    }

    return {
      valid: true,
      isClaimed,
      status: dockingRecord.status,
      projectTitle: dockingRecord.project?.title,
      projectId: dockingRecord.project?.id,
      institutionId: dockingRecord.institutionId,
      researcherId: dockingRecord.researcherId,
      message,
    };
  }

  /**
   * 获取认领状态
   */
  async getClaimStatus(recordId: string) {
    const dockingRecord = await this.prisma.dockingRecord.findUnique({
      where: { id: recordId },
      select: {
        id: true,
        status: true,
        project: {
          select: {
            title: true,
          },
        },
      },
    });

    if (!dockingRecord) {
      throw new NotFoundException('对接记录不存在');
    }

    // 如果状态是 CONTACTING、NEGOTIATING 或 CONTRACTED，则认为已认领
    const isClaimed = ['CONTACTING', 'NEGOTIATING', 'CONTRACTED'].includes(dockingRecord.status);

    return {
      isClaimed,
      status: dockingRecord.status,
      projectTitle: dockingRecord.project?.title,
    };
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

    // 2. 为包含"项目基本信息"、"药物信息"、"企业联系方式"、"机构基本信息"等标题的文本添加蓝色样式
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
   * 生成认领邮件内容（通用方法，支持所有用户类型）
   * 根据用户类型从数据库获取对应的邮件模板
   */
  private async generateClaimEmail(data: {
    userType: string;
    templateType: string;
    projectTitle: string;
    companyName: string;
    sponsorCompanyName?: string; // 申办方企业名称（项目发起者）
    claimantCompanyName?: string; // 认领企业名称（当前登录用户的企业）
    userName: string;
    userEmail: string;
    userPhone: string;
    userCompany: string;
    institutionName: string;
    institutionLevel: string;
    institutionRegion: string;
    institutionCity: string;
    institutionAddress: string;
    institutionDescription: string;
    institutionPhone: string;
    institutionEmail: string;
    drugFiling: string;
    deviceFiling: string;
    qualifications: Array<{ name: string; url: string }>;
    contactName: string;
    contactPhone: string;
    contactEmail: string;
    companyPhone?: string;
    companyEmail?: string;
    companyContact?: string;
    // 新增：认领企业联系方式（当前登录用户的企业）
    claimantCompanyContact?: string;
    claimantCompanyEmail?: string;
    claimantCompanyPhone?: string;
    // CRO机构相关信息
    clinicalStages?: string;
    therapeuticAreas?: string;
    projectRecords?: string;
    // SMO机构相关信息
    serviceScope?: string;
    serviceRegions?: string;
    cooperativeInstitutions?: string;
    teamSize?: string;
    professionalBackground?: string;
    caseRecords?: string;
  }): Promise<{ subject: string; content: string }> {
    const { templateType } = data;

    // 统一从数据库查找对应的模板（包括医疗机构用户）
    let customTemplate = await this.prisma.emailTemplate.findFirst({
      where: {
        type: templateType as any,
        isDefault: true,
      },
    });

    if (customTemplate) {
      // 使用自定义模板
      const levelMap: Record<string, string> = {
        LEVEL_3A: '三级甲等',
        LEVEL_3B: '三级乙等',
        LEVEL_2A: '二级甲等',
        LEVEL_2B: '二级乙等',
        OTHER: '其他',
      };

      // 格式化资质信息
      const qualificationsText = data.qualifications.length > 0
        ? data.qualifications.map((q, idx) => `${idx + 1}. ${q.name}：${q.url}`).join('\n')
        : '';

      // 准备模板变量
      const variables: Record<string, any> = {
        projectTitle: data.projectTitle,
        // companyName 保持为申办方名称（向后兼容）
        companyName: data.companyName,
        // 新增：申办方企业名称（项目发起者）
        sponsorCompanyName: data.sponsorCompanyName || data.companyName || '',
        // 新增：认领企业名称（当前登录用户的企业）
        claimantCompanyName: data.claimantCompanyName || data.userCompany || '',
        userName: data.userName,
        userEmail: data.userEmail,
        userPhone: data.userPhone,
        userCompany: data.userCompany,
        institutionName: data.institutionName,
        institutionLevel: data.institutionLevel ? (levelMap[data.institutionLevel] || data.institutionLevel) : '',
        institutionRegion: data.institutionRegion || '',
        institutionCity: data.institutionCity || '',
        institutionAddress: data.institutionAddress || '',
        institutionDescription: data.institutionDescription || '',
        institutionPhone: data.institutionPhone || '',
        institutionEmail: data.institutionEmail || '',
        drugFiling: data.drugFiling || '',
        deviceFiling: data.deviceFiling || '',
        qualifications: qualificationsText,
        contactName: data.contactName || '',
        contactPhone: data.contactPhone || '',
        contactEmail: data.contactEmail || '',
        // 申办方联系方式（项目发起者）- 保持向后兼容
        companyPhone: data.companyPhone || '',
        companyEmail: data.companyEmail || '',
        companyContact: data.companyContact || '',
        // 新增：认领企业联系方式（当前登录用户的企业）
        claimantCompanyContact: data.claimantCompanyContact || data.contactName || '',
        claimantCompanyEmail: data.claimantCompanyEmail || data.contactEmail || '',
        claimantCompanyPhone: data.claimantCompanyPhone || data.contactPhone || '',
        // CRO机构相关信息
        clinicalStages: data.clinicalStages || '',
        therapeuticAreas: data.therapeuticAreas || '',
        projectRecords: data.projectRecords || '',
        // SMO机构相关信息
        serviceScope: data.serviceScope || '',
        serviceRegions: data.serviceRegions || '',
        cooperativeInstitutions: data.cooperativeInstitutions || '',
        teamSize: data.teamSize || '',
        professionalBackground: data.professionalBackground || '',
        caseRecords: data.caseRecords || '',
        // 兼容变量名
        applicantName: data.userName || '',
        applicantEmail: data.userEmail || '',
        applicantPhone: data.userPhone || '',
        applicantCompany: data.userCompany || '',
      };

      const subject = this.replaceTemplateVariables(customTemplate.subject, variables);
      let content = this.replaceTemplateVariables(customTemplate.content, variables);

      // 应用邮件样式
      content = this.applyEmailStyles(content);

      return { subject, content };
    }

    // 如果没有找到自定义模板，使用默认模板
    const defaultSubject = `项目认领申请：${data.projectTitle}`;
    const defaultContent = this.generateDefaultClaimEmail(data);
    const styledContent = this.applyEmailStyles(defaultContent);

    return { subject: defaultSubject, content: styledContent };
  }

  /**
   * 生成默认认领邮件内容（用于个人、CRO、SMO、申办方用户）
   */
  private generateDefaultClaimEmail(data: {
    projectTitle: string;
    companyName: string;
    userName: string;
    userEmail: string;
    userPhone: string;
    userCompany: string;
    contactName: string;
    contactPhone: string;
    contactEmail: string;
  }): string {
    const {
      projectTitle,
      companyName,
      userName,
      userEmail,
      userPhone,
      userCompany,
      contactName,
      contactPhone,
      contactEmail,
    } = data;

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, "Microsoft YaHei", sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #52c41a; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 5px 5px; }
    .section { margin-bottom: 25px; }
    .section-title { font-size: 18px; font-weight: bold; color: #52c41a; margin-bottom: 10px; border-bottom: 2px solid #52c41a; padding-bottom: 5px; }
    .info-row { margin: 8px 0; }
    .info-label { font-weight: bold; color: #666; display: inline-block; width: 140px; }
    .info-value { color: #333; }
    .highlight { background: #e6f7ff; padding: 15px; border-left: 4px solid #1890ff; margin: 15px 0; }
    .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #999; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>项目认领申请</h1>
    </div>
    <div class="content">
      <p>尊敬的<strong>${companyName}</strong>申办方：</p>
      
      <p>您好！<strong>${userName}</strong>已认领项目 <strong>${projectTitle}</strong>，详情如下：</p>

      <div class="section">
        <div class="section-title">申请者信息</div>
        <div class="info-row">
          <span class="info-label">姓名：</span>
          <span class="info-value"><strong>${userName}</strong></span>
        </div>
        ${userEmail ? `
        <div class="info-row">
          <span class="info-label">邮箱：</span>
          <span class="info-value">${userEmail}</span>
        </div>
        ` : ''}
        ${userPhone ? `
        <div class="info-row">
          <span class="info-label">电话：</span>
          <span class="info-value">${userPhone}</span>
        </div>
        ` : ''}
        ${userCompany ? `
        <div class="info-row">
          <span class="info-label">公司：</span>
          <span class="info-value">${userCompany}</span>
        </div>
        ` : ''}
      </div>

      <div class="section">
        <div class="section-title">联系方式</div>
        ${contactName ? `
        <div class="info-row">
          <span class="info-label">联系人：</span>
          <span class="info-value">${contactName}</span>
        </div>
        ` : ''}
        ${contactPhone ? `
        <div class="info-row">
          <span class="info-label">联系电话：</span>
          <span class="info-value">${contactPhone}</span>
        </div>
        ` : ''}
        ${contactEmail ? `
        <div class="info-row">
          <span class="info-label">联系邮箱：</span>
          <span class="info-value">${contactEmail}</span>
        </div>
        ` : ''}
      </div>

      <div class="highlight">
        <strong>温馨提示：</strong>如有合作意向，请直接联系申请者，或通过平台进行对接。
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
  }

  /**
   * 生成机构认领推送给申办方的邮件内容
   * 优先使用自定义模板"机构认领推送给申办方模板"，如果没有则使用默认模板
   */
  private async generateInstitutionClaimEmail(data: {
    projectTitle: string;
    companyName: string;
    sponsorCompanyName?: string; // 申办方企业名称（项目发起者）
    claimantCompanyName?: string; // 认领企业名称（当前登录用户的企业）
    institutionName: string;
    institutionLevel: string;
    institutionRegion: string;
    institutionCity: string;
    institutionAddress: string;
    institutionDescription: string;
    institutionPhone: string;
    institutionEmail: string;
    drugFiling: string;
    deviceFiling: string;
    qualifications: Array<{ name: string; url: string }>;
    contactName: string;
    contactPhone: string;
    contactEmail: string;
    // 申办方联系方式（项目发起者）
    companyPhone?: string;
    companyEmail?: string;
    companyContact?: string;
    // 认领企业联系方式（当前登录用户的企业）
    claimantCompanyContact?: string;
    claimantCompanyEmail?: string;
    claimantCompanyPhone?: string;
  }): Promise<{ subject: string; content: string }> {
    // 尝试从数据库查找机构认领推送给申办方的模板（通过类型识别）
    // 优先查找 INSTITUTION_CLAIM_TO_SPONSOR 类型的模板，如果没有则查找 CUSTOM 类型且名称为"机构认领推送给申办方模板"的模板（向后兼容）
    let customTemplate = await this.prisma.emailTemplate.findFirst({
      where: {
        type: 'INSTITUTION_CLAIM_TO_SPONSOR' as any,
        isDefault: true,
      },
    });

    // 如果没有找到，尝试向后兼容：查找 CUSTOM 类型且名称为"机构认领推送给申办方模板"的模板
    if (!customTemplate) {
      customTemplate = await this.prisma.emailTemplate.findFirst({
        where: {
          name: '机构认领推送给申办方模板',
          type: 'CUSTOM',
        },
      });
    }

    if (customTemplate) {
      // 使用自定义模板
      const levelMap: Record<string, string> = {
        LEVEL_3A: '三级甲等',
        LEVEL_3B: '三级乙等',
        LEVEL_2A: '二级甲等',
        LEVEL_2B: '二级乙等',
        OTHER: '其他',
      };

      // 格式化资质信息
      const qualificationsText = data.qualifications.length > 0
        ? data.qualifications.map((q, idx) => `${idx + 1}. ${q.name}：${q.url}`).join('\n')
        : '';

      // 准备模板变量
      const variables = {
        projectTitle: data.projectTitle,
        // companyName 保持为申办方名称（向后兼容）
        companyName: data.companyName,
        // 新增：申办方企业名称（项目发起者）
        sponsorCompanyName: data.sponsorCompanyName || data.companyName || '',
        // 新增：认领企业名称（当前登录用户的企业）
        claimantCompanyName: data.claimantCompanyName || '',
        institutionName: data.institutionName,
        institutionLevel: data.institutionLevel ? (levelMap[data.institutionLevel] || data.institutionLevel) : '',
        institutionRegion: data.institutionRegion || '',
        institutionCity: data.institutionCity || '',
        institutionAddress: data.institutionAddress || '',
        institutionDescription: data.institutionDescription || '',
        institutionPhone: data.institutionPhone || '',
        institutionEmail: data.institutionEmail || '',
        drugFiling: data.drugFiling || '',
        deviceFiling: data.deviceFiling || '',
        qualifications: qualificationsText,
        contactName: data.contactName || '',
        contactPhone: data.contactPhone || '',
        contactEmail: data.contactEmail || '',
        // 申办方联系方式（项目发起者）- 保持向后兼容
        companyPhone: data.companyPhone || '',
        companyEmail: data.companyEmail || '',
        companyContact: data.companyContact || '',
        // 新增：认领企业联系方式（当前登录用户的企业）
        claimantCompanyContact: data.claimantCompanyContact || data.contactName || '',
        claimantCompanyEmail: data.claimantCompanyEmail || data.contactEmail || '',
        claimantCompanyPhone: data.claimantCompanyPhone || data.contactPhone || '',
        // 兼容变量名：支持 applicantPhone 和 applicantEmail（映射到机构电话和邮箱）
        applicantPhone: data.institutionPhone || '',
        applicantEmail: data.institutionEmail || '',
      };

      const subject = this.replaceTemplateVariables(customTemplate.subject, variables);
      let content = this.replaceTemplateVariables(customTemplate.content, variables);

      // 应用邮件样式：浅灰色背景、标题颜色、分割线、温馨提示浅黄色背景
      content = this.applyEmailStyles(content);

      return { subject, content };
    }

    // 如果没有自定义模板，使用默认模板
    let emailContent = this.generateInstitutionDockingEmail(data);
    const emailSubject = `医疗机构项目对接：${data.projectTitle}`;

    // 应用邮件样式：浅灰色背景、标题颜色、分割线、温馨提示浅黄色背景
    emailContent = this.applyEmailStyles(emailContent);

    return { subject: emailSubject, content: emailContent };
  }

  /**
   * 生成医疗机构对接邮件内容（含资质信息）- 默认模板
   */
  private generateInstitutionDockingEmail(data: {
    projectTitle: string;
    companyName: string;
    institutionName: string;
    institutionLevel: string;
    institutionRegion: string;
    institutionCity: string;
    institutionAddress: string;
    institutionDescription: string;
    institutionPhone: string;
    institutionEmail: string;
    drugFiling: string;
    deviceFiling: string;
    qualifications: Array<{ name: string; url: string }>;
    contactName: string;
    contactPhone: string;
    contactEmail: string;
  }): string {
    const {
      projectTitle,
      companyName,
      institutionName,
      institutionLevel,
      institutionRegion,
      institutionCity,
      institutionAddress,
      institutionDescription,
      institutionPhone,
      institutionEmail,
      drugFiling,
      deviceFiling,
      qualifications,
      contactName,
      contactPhone,
      contactEmail,
    } = data;

    const levelMap: Record<string, string> = {
      LEVEL_3A: '三级甲等',
      LEVEL_3B: '三级乙等',
      LEVEL_2A: '二级甲等',
      LEVEL_2B: '二级乙等',
      OTHER: '其他',
    };

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, "Microsoft YaHei", sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #52c41a; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 5px 5px; }
    .section { margin-bottom: 25px; }
    .section-title { font-size: 18px; font-weight: bold; color: #52c41a; margin-bottom: 10px; border-bottom: 2px solid #52c41a; padding-bottom: 5px; }
    .info-row { margin: 8px 0; }
    .info-label { font-weight: bold; color: #666; display: inline-block; width: 140px; }
    .info-value { color: #333; }
    .highlight { background: #e6f7ff; padding: 15px; border-left: 4px solid #1890ff; margin: 15px 0; }
    .qualification-item { margin: 10px 0; padding: 10px; background: white; border-radius: 4px; }
    .qualification-link { color: #1890ff; text-decoration: none; }
    .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #999; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>医疗机构项目对接</h1>
    </div>
    <div class="content">
      <p>尊敬的<strong>${companyName}</strong>申办方：</p>
      
      <p>您好！<strong>${institutionName}</strong>已认领项目 <strong>${projectTitle}</strong>，现向您推送${institutionName}信息及资质，请查收。</p>

      <div class="section">
        <div class="section-title">医疗机构基本信息</div>
        <div class="info-row">
          <span class="info-label">机构名称：</span>
          <span class="info-value"><strong>${institutionName}</strong></span>
        </div>
        ${institutionLevel ? `
        <div class="info-row">
          <span class="info-label">机构等级：</span>
          <span class="info-value">${levelMap[institutionLevel] || institutionLevel}</span>
        </div>
        ` : ''}
        ${institutionRegion || institutionCity ? `
        <div class="info-row">
          <span class="info-label">所在地区：</span>
          <span class="info-value">${institutionRegion || ''}${institutionCity ? ` ${institutionCity}` : ''}</span>
        </div>
        ` : ''}
        ${institutionAddress ? `
        <div class="info-row">
          <span class="info-label">机构地址：</span>
          <span class="info-value">${institutionAddress}</span>
        </div>
        ` : ''}
        ${institutionDescription ? `
        <div class="info-row">
          <span class="info-label">机构简介：</span>
          <span class="info-value">${institutionDescription}</span>
        </div>
        ` : ''}
      </div>

      ${drugFiling || deviceFiling ? `
      <div class="section">
        <div class="section-title">备案信息</div>
        ${drugFiling ? `
        <div class="info-row">
          <span class="info-label">药物临床试验机构备案号：</span>
          <span class="info-value">${drugFiling}</span>
        </div>
        ` : ''}
        ${deviceFiling ? `
        <div class="info-row">
          <span class="info-label">医疗器械临床试验机构备案号：</span>
          <span class="info-value">${deviceFiling}</span>
        </div>
        ` : ''}
      </div>
      ` : ''}

      ${qualifications.length > 0 ? `
      <div class="section">
        <div class="section-title">机构资质证明</div>
        ${qualifications.map((q, idx) => `
        <div class="qualification-item">
          <strong>${idx + 1}. ${q.name}</strong><br>
          <a href="${q.url}" target="_blank" class="qualification-link">查看资质文件</a>
        </div>
        `).join('')}
      </div>
      ` : ''}

      <div class="section">
        <div class="section-title">医疗机构联系方式</div>
        ${contactName ? `
        <div class="info-row">
          <span class="info-label">联系人：</span>
          <span class="info-value">${contactName}</span>
        </div>
        ` : ''}
        ${contactPhone ? `
        <div class="info-row">
          <span class="info-label">联系电话：</span>
          <span class="info-value">${contactPhone}</span>
        </div>
        ` : ''}
        ${contactEmail ? `
        <div class="info-row">
          <span class="info-label">联系邮箱：</span>
          <span class="info-value">${contactEmail}</span>
        </div>
        ` : ''}
        ${institutionPhone && institutionPhone !== contactPhone ? `
        <div class="info-row">
          <span class="info-label">机构电话：</span>
          <span class="info-value">${institutionPhone}</span>
        </div>
        ` : ''}
        ${institutionEmail && institutionEmail !== contactEmail ? `
        <div class="info-row">
          <span class="info-label">机构邮箱：</span>
          <span class="info-value">${institutionEmail}</span>
        </div>
        ` : ''}
      </div>

      <div class="highlight">
        <strong>温馨提示：</strong>如有合作意向，请直接联系医疗机构方，或通过平台进行对接。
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
  }
}

