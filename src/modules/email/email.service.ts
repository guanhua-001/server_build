import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    // 从环境变量获取邮件配置
    const emailHost = this.configService.get<string>('EMAIL_HOST');
    const emailPort = this.configService.get<number>('EMAIL_PORT');
    const emailUser = this.configService.get<string>('EMAIL_USER');
    const emailPass = this.configService.get<string>('EMAIL_PASS');
    
    // 检查环境变量是否配置
    if (!emailUser || !emailPass) {
      this.logger.error('❌ 邮件配置未设置！请在 .env 文件中配置 EMAIL_USER 和 EMAIL_PASS');
      this.logger.error('   示例：');
      this.logger.error('   EMAIL_USER=your-email@163.com');
      this.logger.error('   EMAIL_PASS=your-authorization-code');
      throw new Error('邮件服务配置缺失：请设置 EMAIL_USER 和 EMAIL_PASS 环境变量');
    }

    // 初始化邮件传输器
    this.transporter = nodemailer.createTransport({
      host: emailHost,
      port: emailPort,
      secure: true, // 使用 SSL
      auth: {
        user: emailUser, 
        pass: emailPass, 
      },
    });

    // 验证邮件配置
    this.verifyConnection();
  }

  /**
   * 验证邮件服务器连接
   */
  private async verifyConnection() {
    try {
      await this.transporter.verify();
      this.logger.log('✅ 邮件服务器连接成功');
    } catch (error) {
      this.logger.error('❌ 邮件服务器连接失败:', error);
    }
  }

  /**
   * 发送重置密码验证码邮件
   */
  async sendResetPasswordCode(email: string, code: string) {
    const emailFromName = this.configService.get<string>('EMAIL_FROM_NAME', '医疗平台');
    const emailUser = this.configService.get<string>('EMAIL_USER');

    if (!emailUser) {
      throw new Error('邮件服务配置错误：EMAIL_USER 未设置');
    }

    const subject = '密码重置验证码';
    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, "Microsoft YaHei", sans-serif; background-color: #f5f5f5; padding: 24px; }
    .container { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 8px; padding: 24px 28px 28px; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08); }
    .title { font-size: 18px; font-weight: 600; color: #111827; margin-bottom: 16px; }
    .code-box { margin: 20px 0; padding: 16px 20px; background: #eff6ff; border-radius: 8px; text-align: center; letter-spacing: 6px; font-size: 24px; font-weight: 700; color: #1d4ed8; }
    .tips { font-size: 14px; color: #4b5563; line-height: 1.7; }
    .footer { margin-top: 24px; font-size: 12px; color: #9ca3af; border-top: 1px solid #e5e7eb; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="title">密码重置验证码</div>
    <p class="tips">您正在申请重置密码，请在 10 分钟内在页面中输入下方验证码：</p>
    <div class="code-box">${code}</div>
    <p class="tips">如果这不是您的操作，请忽略本邮件，账号安全不会受到影响。</p>
    <div class="footer">
      此邮件由系统自动发送，请勿直接回复。如有疑问，请联系平台管理员。
    </div>
  </div>
</body>
</html>
    `.trim();

    await this.transporter.sendMail({
      from: `"${emailFromName}" <${emailUser}>`,
      to: email,
      subject,
      html,
    });

    this.logger.log(`✅ 重置密码验证码邮件已发送至: ${email}`);
  }

  /**
   * 发送项目参与申请邮件
   */
  async sendProjectApplicationEmail(data: {

    projectId: string;
    projectTitle: string;
    applicantEmail: string;
    applicantName?: string;
    applicantPhone?: string;
    applicantCompany?: string;
    ccEmail?: string; // 抄送邮箱（医疗机构对接人）
    userId?: string; // 申请者用户ID（医疗机构对接人）
  }) {
    const { projectId, projectTitle, applicantEmail, applicantName, applicantPhone, applicantCompany, ccEmail, userId } = data;

    // 获取项目信息，找到项目需求方的邮箱
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: {
        contactEmail: true,
        contactName: true,
        contactCompanyName: true,
        sponsorId: true,
      },
    });

    if (!project) {
      throw new Error('项目不存在');
    }

    if (!project.contactEmail) {
      throw new Error('项目需求方未提供邮箱地址');
    }

    // 调试日志：检查传递的参数
    this.logger.debug(`📧 邮件服务接收到的参数: applicantPhone="${applicantPhone}", applicantCompany="${applicantCompany}"`);

    // 获取用户类型，根据用户类型选择对应的邮件模板
    let userType: string | null = null;
    let templateType = 'PROJECT_APPLICATION'; // 默认模板类型
    if (userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { userType: true },
      });
      if (user) {
        userType = user.userType;
        // 根据用户类型映射到对应的邮件模板类型
        const templateTypeMap: Record<string, string> = {
          SINGLE: 'SINGLE_CLAIM',
          MEDICAL_INSTITUTION: 'INSTITUTION_CLAIM',
          CRO: 'CRO_CLAIM',
          SMO: 'SMO_CLAIM',
          ENTERPRISE: 'SPONSOR_CLAIM',
        };
        templateType = templateTypeMap[userType] || 'PROJECT_APPLICATION';
      }
    }

    // 尝试从数据库获取对应的邮件模板
    let emailSubject = `项目参与申请：${projectTitle}`;
    let emailContent = '';

    if (templateType !== 'PROJECT_APPLICATION') {
      // 对于认领类型的模板，尝试从数据库获取
      const customTemplate = await this.prisma.emailTemplate.findFirst({
        where: {
          type: templateType as any,
          isDefault: true,
        },
      });

      if (customTemplate) {
        // 获取申请者的企业信息（如果是企业用户）
        let claimantCompanyName = '';
        let claimantCompanyContact = '';
        let claimantCompanyEmail = '';
        let claimantCompanyPhone = '';
        
        if (userId && userType === 'ENTERPRISE') {
          const userWithCompany = await this.prisma.user.findUnique({
            where: { id: userId },
            include: { 
              companyInfo: { 
                select: { 
                  companyName: true,
                  contactName: true,
                  contactEmail: true,
                  contactPhone: true,
                } 
              } 
            },
          });
          claimantCompanyName = userWithCompany?.companyInfo?.companyName || applicantCompany || '';
          claimantCompanyContact = userWithCompany?.companyInfo?.contactName || applicantName || '';
          claimantCompanyEmail = userWithCompany?.companyInfo?.contactEmail || applicantEmail || '';
          claimantCompanyPhone = userWithCompany?.companyInfo?.contactPhone || applicantPhone || '';
        } else {
          claimantCompanyName = applicantCompany || '';
          claimantCompanyContact = applicantName || '';
          claimantCompanyEmail = applicantEmail || '';
          claimantCompanyPhone = applicantPhone || '';
        }

        // 申办方企业名称（项目发起者）
        const sponsorCompanyName = project.contactCompanyName || '';
        // 申办方联系方式（项目发起者）
        const sponsorCompanyContact = project.contactName || '';
        const sponsorCompanyEmail = project.contactEmail || '';
        const sponsorCompanyPhone = ''; // 项目表中可能没有电话字段

        // 准备模板变量
        const variables: Record<string, any> = {
          projectTitle,
          projectContactName: project.contactName || project.contactCompanyName || '项目需求方',
          applicantName: applicantName || applicantCompany || '项目申请者',
          applicantEmail,
          applicantPhone: applicantPhone || '',
          applicantCompany: applicantCompany || '',
          // companyName 保持为申办方名称（向后兼容）
          companyName: sponsorCompanyName,
          // 新增：申办方企业名称（项目发起者）
          sponsorCompanyName: sponsorCompanyName,
          // 新增：认领企业名称（当前登录用户的企业）
          claimantCompanyName: claimantCompanyName,
          // 申办方联系方式（项目发起者）- 保持向后兼容
          companyContact: sponsorCompanyContact,
          companyEmail: sponsorCompanyEmail,
          companyPhone: sponsorCompanyPhone,
          // 新增：认领企业联系方式（当前登录用户的企业）
          claimantCompanyContact: claimantCompanyContact,
          claimantCompanyEmail: claimantCompanyEmail,
          claimantCompanyPhone: claimantCompanyPhone,
        };

        emailSubject = this.replaceTemplateVariables(customTemplate.subject, variables);
        emailContent = this.replaceTemplateVariables(customTemplate.content, variables);
        // 应用邮件样式
        emailContent = this.applyEmailStyles(emailContent);
      }
    }

    // 如果没有找到自定义模板，使用默认模板
    if (!emailContent) {
      emailContent = this.generateEmailContent({
        projectTitle,
        applicantName: applicantName || applicantCompany || '项目申请者',
        applicantEmail,
        applicantPhone,
        applicantCompany,
        projectContactName: project.contactName || project.contactCompanyName || '项目需求方',
      });
    }

    // 获取申请者的机构ID（如果申请者是医疗机构用户）
    let institutionId: string | null = null;
    if (userId) {
      const applicantInstitution = await this.prisma.institution.findFirst({
        where: { userId },
        select: { id: true },
      });
      institutionId = applicantInstitution?.id || null;
      if (institutionId) {
        this.logger.log(`📋 申请者机构ID: ${institutionId}`);
      }
    }

    // 1. 创建或查找对接记录
    let dockingRecord = await this.prisma.dockingRecord.findFirst({
      where: {
        projectId,
        researcherId: userId || null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!dockingRecord) {
      // 创建新的对接记录
      dockingRecord = await this.prisma.dockingRecord.create({
        data: {
          projectId,
          sponsorId: project.sponsorId || '', // 项目需求方（申办方）
          researcherId: userId || null, // 申请者（研究者/医疗机构对接人）
          institutionId: institutionId, // 申请者关联的机构ID
          status: 'PENDING',
          title: `项目对接：${projectTitle}`,
          description: `医疗机构申请参与项目：${projectTitle}`,
          contactName: applicantName || applicantCompany || '项目申请者',
          contactPhone: applicantPhone || null,
          contactEmail: applicantEmail,
        },
      });
      this.logger.log(`✅ 创建对接记录: ${dockingRecord.id}, 机构ID: ${institutionId || '无'}`);
    } else if (!dockingRecord.institutionId && institutionId) {
      // 如果已有记录但没有机构ID，更新它
      dockingRecord = await this.prisma.dockingRecord.update({
        where: { id: dockingRecord.id },
        data: { institutionId },
      });
      this.logger.log(`✅ 更新对接记录机构ID: ${dockingRecord.id} -> ${institutionId}`);
    }

    // 2. 创建对接邮件记录
    const recipients = [project.contactEmail];
    const ccList = ccEmail && ccEmail !== project.contactEmail ? [ccEmail] : [];

    const dockingEmail = await this.prisma.dockingEmail.create({
      data: {
        dockingRecordId: dockingRecord.id,
        templateType: templateType as any,
        subject: emailSubject,
        content: emailContent,
        recipients: JSON.stringify(recipients),
        cc: ccList.length > 0 ? JSON.stringify(ccList) : null,
        status: 'PENDING',
      },
    });

    // 3. 同时创建 emailRecord 记录（保持向后兼容）
    const emailRecord = await (this.prisma as any).emailRecord.create({
      data: {
        projectId,
        projectTitle,
        fromEmail: applicantEmail,
        fromName: applicantName || applicantCompany || '项目申请者',
        toEmail: project.contactEmail,
        toName: project.contactName || project.contactCompanyName || '项目需求方',
        subject: emailSubject,
        content: emailContent,
        status: 'PENDING' as any,
      },
    });

    try {
  
      // 发送邮件
      const emailFromName = this.configService.get<string>('EMAIL_FROM_NAME', '医疗平台');
      const emailUser = this.configService.get<string>('EMAIL_USER');
      
      if (!emailUser) {
        throw new Error('邮件服务配置错误：EMAIL_USER 未设置');
      }
      
      // 构建邮件选项
      // 发送方：平台官方邮箱
      // 接收方：企业对接人（项目需求方）
      // 抄送：医疗机构对接人（当前登录用户）
      const mailOptions: any = {
        from: `"${emailFromName}" <${emailUser}>`,
        to: project.contactEmail, // 主收件人：企业对接人
        subject: emailRecord.subject,
        html: emailRecord.content,
        replyTo: applicantEmail, // 设置回复地址为申请者邮箱
      };

      // 如果有抄送邮箱，添加到抄送列表
      if (ccEmail && ccEmail !== project.contactEmail) {
        mailOptions.cc = ccEmail;
        this.logger.log(`📧 邮件抄送: ${ccEmail}`);
      }

      const info = await this.transporter.sendMail(mailOptions);

      const sentAt = new Date();

      // 更新对接邮件记录状态为成功
      await this.prisma.dockingEmail.update({
        where: { id: dockingEmail.id },
        data: {
          status: 'SENT',
          sentAt,
        },
      });

      // 更新 emailRecord 状态为成功（保持向后兼容）
      await (this.prisma as any).emailRecord.update({
        where: { id: emailRecord.id },
        data: {
          status: 'SENT',
          sentAt,
        },
      });

      const recipients = [project.contactEmail];
      if (ccEmail && ccEmail !== project.contactEmail) {
        recipients.push(`CC: ${ccEmail}`);
      }
      this.logger.log(`✅ 邮件发送成功: ${dockingEmail.id} -> ${recipients.join(', ')}`);
      this.logger.debug(`邮件消息ID: ${info.messageId}`);

      return {
        success: true,
        emailRecordId: emailRecord.id,
        dockingEmailId: dockingEmail.id,
        dockingRecordId: dockingRecord.id,
        messageId: info.messageId,
      };
    } catch (error) {
      // 更新状态为失败
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      // 更新对接邮件记录状态为失败
      await this.prisma.dockingEmail.update({
        where: { id: dockingEmail.id },
        data: {
          status: 'FAILED',
          errorMsg: errorMessage,
        },
      });

      // 更新 emailRecord 状态为失败（保持向后兼容）
      await (this.prisma as any).emailRecord.update({
        where: { id: emailRecord.id },
        data: {
          status: 'FAILED',
          errorMessage,
        },
      });

      this.logger.error(`❌ 邮件发送失败: ${dockingEmail.id}`, error);
      throw error;
    }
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
   * 生成邮件内容（HTML格式）
   * 使用固定的邮件模板，自动填充用户信息
   */
  private generateEmailContent(data: {
    projectTitle: string;
    applicantName: string;
    applicantEmail: string;
    applicantPhone?: string;
    applicantCompany?: string;
    projectContactName: string;
  }): string {
    const {
      projectTitle,
      applicantName,
      applicantEmail,
      applicantPhone,
      applicantCompany,
      projectContactName,
    } = data;

    // 调试日志：检查模板中的参数值
    this.logger.debug(`生成邮件内容: applicantPhone="${applicantPhone}", applicantCompany="${applicantCompany}"`);

    // 固定的申请内容模板
    const defaultMessage = `我们对该项目非常感兴趣，希望能够参与其中。我们具备相关的临床研究经验和专业能力，期待与您进一步沟通合作事宜。`;

    return `
<!DOCTYPE html>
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
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      text-align: center;
      border-radius: 8px 8px 0 0;
    }
    .content {
      background: #f9f9f9;
      padding: 30px;
      border-radius: 0 0 8px 8px;
    }
    .info-box {
      background: white;
      padding: 20px;
      margin: 20px 0;
      border-radius: 6px;
      border-left: 4px solid #667eea;
    }
    .info-item {
      margin: 10px 0;
    }
    .info-label {
      font-weight: bold;
      color: #666;
      display: inline-block;
      width: 100px;
    }
    .message-box {
      background: #fff3cd;
      border: 1px solid #ffc107;
      padding: 15px;
      border-radius: 6px;
      margin: 20px 0;
    }
    .footer {
      text-align: center;
      color: #999;
      font-size: 12px;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #eee;
    }
    .button {
      display: inline-block;
      background: #667eea;
      color: white;
      padding: 12px 30px;
      text-decoration: none;
      border-radius: 6px;
      margin: 20px 0;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>项目参与申请</h1>
  </div>
  <div class="content">
    <p>尊敬的 <strong>${projectContactName}</strong>，</p>
    
    <p>您好！我们收到了一个关于项目 <strong>"${projectTitle}"</strong> 的参与申请，详情如下：</p>
    
    <div class="info-box">
      <h3 style="margin-top: 0; color: #667eea;">申请者信息</h3>
      <div class="info-item">
        <span class="info-label">姓名：</span>
        <span>${applicantName}</span>
      </div>
      <div class="info-item">
        <span class="info-label">邮箱：</span>
        <span>${applicantEmail}</span>
      </div>
      ${applicantPhone && applicantPhone.trim() ? `<div class="info-item"><span class="info-label">电话：</span><span>${applicantPhone}</span></div>` : ''}
      ${applicantCompany && applicantCompany.trim() ? `<div class="info-item"><span class="info-label">机构：</span><span>${applicantCompany}</span></div>` : ''}
    </div>
    
    <div class="message-box">
      <h3 style="margin-top: 0;">申请说明</h3>
      <p style="white-space: pre-wrap;">${defaultMessage}</p>
    </div>
    
    <p>请及时查看并回复申请者。您可以直接回复此邮件，邮件将自动转发给申请者。</p>
    
    <p style="text-align: center;">
      <a href="mailto:${applicantEmail}" class="button">回复申请者</a>
    </p>
    
    <div class="footer">
      <p>此邮件由医疗平台系统自动发送。</p>
      <p>发送方：平台官方邮箱 | 接收方：企业对接人 | 抄送：医疗机构对接人</p>
      <p>如有疑问，请联系平台管理员。</p>
    </div>
  </div>
</body>
</html>
    `.trim();
  }

  /**
   * 获取邮件发送记录列表
   */
  async getEmailRecords(params: {
    page?: number;
    limit?: number;
    projectId?: string;
    status?: string;
    toEmail?: string;
  }) {
    const { page = 1, limit = 10, projectId, status, toEmail } = params;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (projectId) {
      where.projectId = projectId;
    }

    if (status) {
      where.status = status as any;
    }

    if (toEmail) {
      where.toEmail = { contains: toEmail };
    }

    const [records, total] = await Promise.all([
      (this.prisma as any).emailRecord.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      (this.prisma as any).emailRecord.count({ where }),
    ]);

    return {
      data: records,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 获取邮件发送记录详情
   */
  async getEmailRecordById(id: string) {
    return (this.prisma as any).emailRecord.findUnique({
      where: { id },
    });
  }

  /**
   * 发送通用邮件（供其他服务调用）
   */
  async sendGenericEmail(data: {
    to: string | string[];
    subject: string;
    html: string;
    cc?: string | string[];
    replyTo?: string;
  }) {
    const emailFromName = this.configService.get<string>('EMAIL_FROM_NAME', '医疗平台');
    const emailUser = this.configService.get<string>('EMAIL_USER');
    
    if (!emailUser) {
      throw new Error('邮件服务配置错误：EMAIL_USER 未设置');
    }

    const mailOptions: any = {
      from: `"${emailFromName}" <${emailUser}>`,
      to: Array.isArray(data.to) ? data.to.join(',') : data.to,
      subject: data.subject,
      html: data.html,
    };

    if (data.cc) {
      mailOptions.cc = Array.isArray(data.cc) ? data.cc.join(',') : data.cc;
    }

    if (data.replyTo) {
      mailOptions.replyTo = data.replyTo;
    }

    const info = await this.transporter.sendMail(mailOptions);
    this.logger.log(`✅ 通用邮件发送成功: ${Array.isArray(data.to) ? data.to.join(', ') : data.to}`);
    
    return info;
  }

  /**
   * 创建项目对接记录（不发送邮件）
   */
  async createDockingRecord(data: {
    projectId: string;
    applicantEmail: string;
    applicantName?: string;
    applicantPhone?: string;
    applicantCompany?: string;
    userId?: string; // 申请者用户ID（医疗机构对接人）
  }) {
    const { projectId, applicantEmail, applicantName, applicantPhone, applicantCompany, userId } = data;

    // 必须提供 userId 才能创建对接记录
    if (!userId) {
      throw new Error('用户未登录，无法创建对接记录');
    }

    // 获取项目信息
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: {
        title: true,
        sponsorId: true,
      },
    });

    if (!project) {
      throw new Error('项目不存在');
    }

    // 获取申请者的机构ID（如果申请者是医疗机构用户）
    let institutionId: string | null = null;
    if (userId) {
      const applicantInstitution = await this.prisma.institution.findFirst({
        where: { userId },
        select: { id: true },
      });
      institutionId = applicantInstitution?.id || null;
      if (institutionId) {
        this.logger.log(`📋 申请者机构ID: ${institutionId}`);
      }
    }

    // 检查是否已存在对接记录（必须同时匹配 projectId 和 researcherId）
    let dockingRecord = await this.prisma.dockingRecord.findFirst({
      where: {
        projectId,
        researcherId: userId, // userId 已确保不为空
      },
      orderBy: { createdAt: 'desc' },
    });

    // 如果已存在对接记录，返回已申请状态
    if (dockingRecord) {
      // 如果已有记录但没有机构ID，更新它
      if (!dockingRecord.institutionId && institutionId) {
        dockingRecord = await this.prisma.dockingRecord.update({
          where: { id: dockingRecord.id },
          data: { institutionId },
        });
        this.logger.log(`✅ 更新对接记录机构ID: ${dockingRecord.id} -> ${institutionId}`);
      }
      
      return {
        success: true,
        dockingRecordId: dockingRecord.id,
        message: '对接记录创建成功',
        alreadyApplied: true, // 标记为已申请
      };
    }

    // 创建新的对接记录
    dockingRecord = await this.prisma.dockingRecord.create({
      data: {
        projectId,
        sponsorId: project.sponsorId || '', // 项目需求方（申办方）
        researcherId: userId, // 申请者（研究者/医疗机构对接人），已确保不为空
        institutionId: institutionId, // 申请者关联的机构ID
        status: 'PENDING',
        title: `项目对接：${project.title}`,
        description: `医疗机构申请参与项目：${project.title}`,
        contactName: applicantName || applicantCompany || '项目申请者',
        contactPhone: applicantPhone || null,
        contactEmail: applicantEmail,
      },
    });
    this.logger.log(`✅ 创建对接记录: ${dockingRecord.id}, 机构ID: ${institutionId || '无'}, 用户ID: ${userId || '无'}`);

    return {
      success: true,
      dockingRecordId: dockingRecord.id,
      message: '对接记录创建成功',
      alreadyApplied: false, // 新创建的记录
    };
  }

  /**
   * 检查用户是否已申请对接某个项目
   */
  async checkDockingStatus(projectId: string, userId: string) {
    const dockingRecord = await this.prisma.dockingRecord.findFirst({
      where: {
        projectId,
        researcherId: userId,
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        status: true,
        createdAt: true,
      },
    });

    return {
      applied: !!dockingRecord,
      status: dockingRecord?.status || null,
      dockingRecordId: dockingRecord?.id || null,
    };
  }

  /**
   * 获取企业用户作为申办方的所有对接记录
   */
  async getSponsorDockingRecords(userId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [records, total] = await Promise.all([
      this.prisma.dockingRecord.findMany({
        where: {
          sponsorId: userId,
        },
        skip,
        take: limit,
        include: {
          project: {
            select: {
              id: true,
              title: true,
              projectNo: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.dockingRecord.count({
        where: {
          sponsorId: userId,
        },
      }),
    ]);

    // 批量获取机构信息
    const institutionIds = records
      .map((r) => r.institutionId)
      .filter((id): id is string => id !== null);
    
    const institutions = await this.prisma.institution.findMany({
      where: { id: { in: institutionIds } },
      select: { id: true, name: true },
    });
    const institutionsMap = new Map(institutions.map((i) => [i.id, i]));

    // 组装返回数据
    const data = records.map((record) => ({
      id: record.id,
      projectId: record.projectId,
      project: record.project
        ? {
            id: record.project.id,
            title: record.project.title,
            projectNo: record.project.projectNo,
          }
        : null,
      institutionId: record.institutionId,
      institution: record.institutionId
        ? institutionsMap.get(record.institutionId) || null
        : null,
      status: record.status,
      title: record.title,
      description: record.description,
      contactName: record.contactName,
      contactPhone: record.contactPhone,
      contactEmail: record.contactEmail,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    }));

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
}

