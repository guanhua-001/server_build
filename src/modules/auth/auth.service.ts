import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma';
import { UsersService } from '../users/users.service';
import {
  LoginDto,
  ChangePasswordDto,
  AdminLoginDto,
  CreateAdminDto,
} from './dto';
import { CreateUserDto } from '../users/dto';
import * as bcrypt from 'bcryptjs';
import svgCaptcha from 'svg-captcha';
import { EmailService } from '../email/email.service';
import { SecurityService } from '../../common/services/security.service';

// 验证码存储（内存存储）
interface VerificationCode {
  code: string;
  email: string;
  expiresAt: number; // 过期时间戳（10分钟）
}

@Injectable()
export class AuthService {
  // 存储验证码：email -> VerificationCode
  private verificationCodes = new Map<string, VerificationCode>();

  constructor(
    private prisma: PrismaService,
    private usersService: UsersService,
    private jwtService: JwtService,
    private emailService: EmailService,
    private configService: ConfigService,
    private securityService?: SecurityService,
  ) {
    // 定期清理过期验证码
    setInterval(() => {
      const now = Date.now();
      for (const [email, vc] of this.verificationCodes.entries()) {
        if (now > vc.expiresAt) {
          this.verificationCodes.delete(email);
        }
      }
    }, 60000); // 每分钟清理一次
  }

  private captchaStore = new Map<
    string,
    {
      code: string;
      expiresAt: number;
    }
  >();

  generateCaptcha() {
    const captcha = svgCaptcha.create({
      size: 4,
      ignoreChars: '0o1ilI',
      noise: 2,
      color: true,
      background: '#f2f2f2',
      width: 100,
      height: 80,
      fontSize: 53,
      charPreset: 'AaBbCcDdEeFfGgHhJjKkLMmNnPpQqRrSsTtUuVvWwXxYyZz23456789',
    });
    const code = captcha.text;
    const token = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const expiresAt = Date.now() + 5 * 60 * 1000;

    this.captchaStore.set(token, {
      code: code.toLowerCase(),
      expiresAt,
    });

    const svg = captcha.data;
    const image = `data:image/svg+xml;base64,${Buffer.from(svg).toString(
      'base64',
    )}`;

    for (const [key, value] of this.captchaStore.entries()) {
      if (value.expiresAt < Date.now()) {
        this.captchaStore.delete(key);
      }
    }

    return {
      token,
      image,
      expireIn: 300,
    };
  }

  private verifyCaptcha(token: string, code: string) {
    const record = this.captchaStore.get(token);

    if (!record) {
      throw new BadRequestException('验证码错误或已过期');
    }

    this.captchaStore.delete(token);

    if (record.expiresAt < Date.now()) {
      throw new BadRequestException('验证码错误或已过期');
    }

    if (record.code !== code.toLowerCase()) {
      throw new BadRequestException('验证码错误或已过期');
    }
  }

  // ==================== 管理员认证 ====================

  async adminLogin(adminLoginDto: AdminLoginDto, ip?: string) {
    this.verifyCaptcha(adminLoginDto.captchaToken, adminLoginDto.captchaCode);
    const admin = await this.prisma.adminUser.findFirst({
      where: {
        OR: [
          { username: adminLoginDto.username },

          { email: adminLoginDto.username },
        ],
      },
    });

    if (!admin) {
      throw new UnauthorizedException('账号或密码错误');
    }

    // 如果用户没有 username，使用 email 作为 username
    if (!admin.username && admin.email) {
      await this.prisma.adminUser.update({
        where: { id: admin.id },
        data: { username: admin.email.split('@')[0] },
      });
      admin.username = admin.email.split('@')[0];
    }

    const isPasswordValid = await bcrypt.compare(
      adminLoginDto.password,
      admin.password,
    );

    if (!isPasswordValid) {
      // 记录认证失败安全日志
      if (this.securityService) {
        this.securityService.logAuthFailure(
          ip || 'Unknown',
          '/api/v2/auth/admin/login',
          `Admin login failed: invalid password (${admin.username})`,
          undefined,
          admin.id,
        ).catch(() => {
          // 静默处理错误
        });
      }
      throw new UnauthorizedException('账号或密码错误');
    }

    if (admin.status !== 'ACTIVE') {
      throw new UnauthorizedException('账户已被禁用？请联系管理员');
    }

    // 更新最后登录时间和IP
    await this.prisma.adminUser.update({
      where: { id: admin.id },
      data: {
        lastLoginAt: new Date(),
        lastLoginIp: ip,
      },
    });

    // 记录登录日志
    await this.prisma.adminOperationLog.create({
      data: {
        adminId: admin.id,
        module: '系统管理',
        action: '管理员登录',
        target: admin.username,
        detail: '管理员登录成功',
        ip: ip,
        status: 'success',
      },
    });

    const payload = {
      sub: admin.id,
      username: admin.username,
      role: admin.role,
      userType: 'ADMIN',
    };

    const adminTokenExpiresIn: string =
      this.configService.get<string>('JWT_ADMIN_EXPIRES_IN') || '30d';

    return {
      admin: {
        id: admin.id,
        username: admin.username,
        email: admin.email,
        name: admin.name,
        avatar: admin.avatar,
        role: admin.role,
        permissions: admin.permissions,
      },
      accessToken: this.jwtService.sign(payload, {
        expiresIn: adminTokenExpiresIn as any,
      }),
    };
  }

  async createAdmin(createAdminDto: CreateAdminDto) {
    const existing = await this.prisma.adminUser.findUnique({
      where: { username: createAdminDto.username },
    });

    if (existing) {
      throw new ConflictException('该账号已被注册');
    }

    const hashedPassword = await bcrypt.hash(createAdminDto.password, 10);

    const admin = await this.prisma.adminUser.create({
      data: {
        username: createAdminDto.username,
        email: createAdminDto.email,
        password: hashedPassword,
        name: createAdminDto.name,
        role: (createAdminDto.role as any) || 'OPERATOR',
        permissions: createAdminDto.permissions
          ? createAdminDto.permissions.join(',')
          : '',
      },
    });

    return {
      id: admin.id,
      username: admin.username,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    };
  }

  async getAdminProfile(adminId: string) {
    const admin = await this.prisma.adminUser.findUnique({
      where: { id: adminId },
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        avatar: true,
        role: true,
        permissions: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    if (!admin) {
      throw new NotFoundException('管理员不存在');
    }

    return admin;
  }

  async changeAdminPassword(
    adminId: string,
    oldPassword: string,
    newPassword: string,
  ) {
    const admin = await this.prisma.adminUser.findUnique({
      where: { id: adminId },
    });

    if (!admin) {
      throw new NotFoundException('管理员不存在');
    }

    const isPasswordValid = await bcrypt.compare(oldPassword, admin.password);

    if (!isPasswordValid) {
      throw new BadRequestException('旧密码错误');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await this.prisma.adminUser.update({
      where: { id: adminId },
      data: { password: hashedPassword },
    });

    return { message: '密码修改成功' };
  }

  // ==================== 普通用户认证 ====================

  async validateUser(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('用户不存在');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('密码错误');
    }

    // 允许 BANNED 用户登录，但只能查看，不能执行写操作
    // BANNED 用户的状态检查由 BannedUserGuard 在写操作时进行
    if (user.status === 'INACTIVE') {
      throw new UnauthorizedException('账户未激活，请先激活账号');
    }

    return user;
  }

  async login(loginDto: LoginDto) {
    if (loginDto.captchaToken && loginDto.captchaCode) {
      this.verifyCaptcha(loginDto.captchaToken, loginDto.captchaCode);
    }
    const user = await this.validateUser(loginDto.email, loginDto.password);

    // 更新最后登录时间
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const payload = {
      sub: user.id,
      email: user.email,
      userType: user.userType,
    };

    const userTokenExpiresIn: string =
      this.configService.get<string>('JWT_USER_EXPIRES_IN') || '30d';

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        userType: user.userType,
      },
      accessToken: this.jwtService.sign(payload, {
        expiresIn: userTokenExpiresIn as any,
      }),
    };
  }

  async register(createUserDto: CreateUserDto) {
    const user = await this.usersService.create(createUserDto);

    return { message: '注册成功' };
  }

  async changePassword(userId: string, changePasswordDto: ChangePasswordDto) {
    const { oldPassword, newPassword } = changePasswordDto;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    const isPasswordValid = await bcrypt.compare(oldPassword, user.password);

    if (!isPasswordValid) {
      throw new BadRequestException('旧密码错误');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return { message: '密码修改成功' };
  }

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user) {
      // 只允许已注册用户获取验证码
      throw new NotFoundException('该邮箱未注册，无法发送重置验证码');
    }

    // 生成 6 位数字验证码
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    // 存储验证码（10分钟有效期）
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10分钟
    this.verificationCodes.set(email, {
      code,
      email,
      expiresAt,
    });

    // 发送邮件验证码
    await this.emailService.sendResetPasswordCode(email, code);

    return {
      message: '重置密码验证码已发送到邮箱',
    };
  }

  async resetPassword(email: string, code: string, newPassword: string) {
    // 验证用户是否存在
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user) {
      throw new NotFoundException('该邮箱未注册');
    }

    // 验证验证码
    const storedCode = this.verificationCodes.get(email);

    if (!storedCode) {
      throw new BadRequestException('验证码已过期或不存在，请重新获取');
    }

    if (Date.now() > storedCode.expiresAt) {
      this.verificationCodes.delete(email);
      throw new BadRequestException('验证码已过期，请重新获取');
    }

    if (storedCode.code !== code) {
      throw new BadRequestException('验证码错误');
    }

    // 验证码正确，删除验证码
    this.verificationCodes.delete(email);

    // 更新密码
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    return {
      message: '密码重置成功',
    };
  }

  async getProfile(userId: string) {
    return this.usersService.findOne(userId);
  }
}
