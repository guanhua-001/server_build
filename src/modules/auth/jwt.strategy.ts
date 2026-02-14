import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>(
        'JWT_SECRET',
        'JWT_SECRET_MEDICAL_PLATFORM',
      ),
    });
  }

  async validate(payload: {
    sub: string;
    username?: string;
    email?: string;
    userType: string;
  }) {
    // 根据用户类型查询不同的表
    if (payload.userType === 'ADMIN') {
      const admin = await this.prisma.adminUser.findUnique({
        where: { id: payload.sub },
      });
      
      // 检查管理员是否存在
      if (!admin) {
        throw new UnauthorizedException('管理员账号不存在或已被删除');
      }
      
      // 检查管理员账号状态
      if (admin.status !== 'ACTIVE') {
        throw new UnauthorizedException('管理员账号已被停用');
      }
      
      return {
        id: admin.id,
        username: admin.username,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        status: admin.status,
        userType: 'ADMIN',
      };
    } else {
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });
      
      // 检查用户是否存在
      if (!user) {
        throw new UnauthorizedException('用户账号不存在或已被删除');
      }
      
      // 允许 BANNED 用户通过验证，但保留状态信息
      // BANNED 用户只能查看，不能执行写操作（由 BannedUserGuard 控制）
      if (user.status === 'INACTIVE') {
        throw new UnauthorizedException('用户账号未激活，请先激活账号');
      }
      
      return {
        id: user.id,
        email: user.email,
        name: user.name,
        userType: user.userType,
        status: user.status,
      };
    }
  }
}
