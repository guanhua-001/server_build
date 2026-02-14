import {
  Controller,
  Post,
  Body,
  Get,
  Query,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { EmailService } from './email.service';
import { SendProjectEmailDto } from './dto/send-project-email.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PrismaService } from '../prisma';

@ApiTags('邮件服务')
@Controller('/web/email')
export class EmailController {
  constructor(
    private readonly emailService: EmailService,
    private readonly prisma: PrismaService,
  ) {}

  @Post('send-project-application')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 发送项目参与申请邮件',
    description: '用户申请参与项目时，发送邮件通知项目需求方。需要登录。',
  })
  async sendProjectApplication(
    @Body() dto: SendProjectEmailDto,
    @Request() req: any,
  ) {
    // 获取项目信息以获取项目标题
    const project = await this.prisma.project.findUnique({
      where: { id: dto.projectId },
      select: { title: true },
    });

    if (!project) {
      throw new Error('项目不存在');
    }

    // 如果用户已登录，使用用户信息补充申请者信息
    const user = req.user;
    const applicantEmail = dto.applicantEmail || user?.email;
    const applicantName = dto.applicantName || user?.name;
    
    // 优先使用 DTO 中的值，如果为空字符串或未提供，则从用户信息中获取
    let applicantPhone = dto.applicantPhone && dto.applicantPhone.trim() 
      ? dto.applicantPhone.trim()
      : undefined;
    
    let applicantCompany = dto.applicantCompany && dto.applicantCompany.trim()
      ? dto.applicantCompany.trim()
      : undefined;

    // 如果 DTO 中没有提供，尝试从用户信息中获取
    if (!applicantPhone && user?.id) {
      const userWithPhone = await this.prisma.user.findUnique({
        where: { id: user.id },
        select: { phone: true },
      });
      applicantPhone = userWithPhone?.phone && userWithPhone.phone.trim() 
        ? userWithPhone.phone.trim() 
        : undefined;
    }

    if (!applicantCompany && user?.id) {
      // 查询用户的机构或企业信息
      const userWithRelations = await this.prisma.user.findUnique({
        where: { id: user.id },
        include: {
          institutionProfile: {
            select: { name: true },
          },
          companyInfo: {
            select: { companyName: true },
          },
        },
      });
      
      // 优先使用机构名称，其次使用企业名称
      applicantCompany = userWithRelations?.institutionProfile?.name?.trim() ||
                        userWithRelations?.companyInfo?.companyName?.trim() ||
                        undefined;
    }
    
    // 调试日志：检查接收到的参数
    console.log('📧 邮件控制器接收到的参数:', {
      dto_applicantPhone: dto.applicantPhone,
      dto_applicantCompany: dto.applicantCompany,
      final_applicantPhone: applicantPhone,
      final_applicantCompany: applicantCompany,
    });
    
    // 抄送邮箱：当前登录用户的邮箱（医疗机构对接人）
    const ccEmail = user?.email;
    const userId = user?.id;

    return this.emailService.sendProjectApplicationEmail({
      projectId: dto.projectId,
      projectTitle: project.title,
      applicantEmail,
      applicantName,
      applicantPhone,
      applicantCompany,
      ccEmail, // 抄送给医疗机构对接人
      userId, // 申请者用户ID（用于创建对接记录）
    });
  }

  @Post('create-docking-record')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 创建项目对接记录',
    description: '用户申请参与项目时，创建对接记录（不发送邮件）。需要登录。',
  })
  async createDockingRecord(
    @Body() dto: SendProjectEmailDto,
    @Request() req: any,
  ) {
    // 如果用户已登录，使用用户信息补充申请者信息
    const user = req.user;
    const applicantEmail = dto.applicantEmail || user?.email;
    const applicantName = dto.applicantName || user?.name;
    
    // 优先使用 DTO 中的值，如果为空字符串或未提供，则从用户信息中获取
    let applicantPhone = dto.applicantPhone && dto.applicantPhone.trim() 
      ? dto.applicantPhone.trim()
      : undefined;
    
    let applicantCompany = dto.applicantCompany && dto.applicantCompany.trim()
      ? dto.applicantCompany.trim()
      : undefined;

    // 如果 DTO 中没有提供，尝试从用户信息中获取
    if (!applicantPhone && user?.id) {
      const userWithPhone = await this.prisma.user.findUnique({
        where: { id: user.id },
        select: { phone: true },
      });
      applicantPhone = userWithPhone?.phone && userWithPhone.phone.trim() 
        ? userWithPhone.phone.trim() 
        : undefined;
    }

    if (!applicantCompany && user?.id) {
      // 查询用户的机构或企业信息
      const userWithRelations = await this.prisma.user.findUnique({
        where: { id: user.id },
        include: {
          institutionProfile: {
            select: { name: true },
          },
          companyInfo: {
            select: { companyName: true },
          },
        },
      });
      
      // 优先使用机构名称，其次使用企业名称
      applicantCompany = userWithRelations?.institutionProfile?.name?.trim() ||
                        userWithRelations?.companyInfo?.companyName?.trim() ||
                        undefined;
    }

    const userId = user?.id;

    return this.emailService.createDockingRecord({
      projectId: dto.projectId,
      applicantEmail,
      applicantName,
      applicantPhone,
      applicantCompany,
      userId,
    });
  }

  @Get('records')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 获取邮件发送记录',
    description: '获取当前用户的邮件发送记录。需要登录。',
  })
  @ApiQuery({ name: 'page', required: false, description: '页码' })
  @ApiQuery({ name: 'limit', required: false, description: '每页数量' })
  @ApiQuery({ name: 'projectId', required: false, description: '项目ID' })
  @ApiQuery({ name: 'status', required: false, description: '发送状态' })
  async getEmailRecords(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('projectId') projectId?: string,
    @Query('status') status?: string,
    @Request() req?: any,
  ) {
    // 只返回当前用户发送的邮件记录
    const user = req?.user;
    return this.emailService.getEmailRecords({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      projectId,
      status,
      toEmail: undefined, // 这里可以根据需要过滤
    });
  }

  @Get('check-docking-status/:projectId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 检查用户对接状态',
    description: '检查当前用户是否已申请对接某个项目。需要登录。',
  })
  async checkDockingStatus(
    @Param('projectId') projectId: string,
    @Request() req: any,
  ) {
    const userId = req.user?.id;
    if (!userId) {
      throw new Error('用户未登录');
    }
    return this.emailService.checkDockingStatus(projectId, userId);
  }

  @Get('sponsor-docking-records')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 获取企业对接记录列表',
    description: '获取当前企业用户作为申办方的所有对接记录。需要登录。',
  })
  @ApiQuery({ name: 'page', required: false, description: '页码', type: Number })
  @ApiQuery({ name: 'limit', required: false, description: '每页数量', type: Number })
  async getSponsorDockingRecords(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Request() req?: any,
  ) {
    const userId = req?.user?.id;
    if (!userId) {
      throw new Error('用户未登录');
    }
    return this.emailService.getSponsorDockingRecords(
      userId,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }
}

