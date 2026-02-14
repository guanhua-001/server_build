import { Controller, Post, Body, Get, Param, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { AdminLoginDto, ChangePasswordDto, CreateAdminDto } from './dto';
import { getClientIP } from '@/common/decorators/client-info.decorator';

/**
 * Admin 管理员认证控制器
 *
 * 所有接口前缀: /api/admin/auth
 *
 * 接口列表:
 * - POST /api/admin/auth/login - 管理员登录
 * - POST /api/admin/auth/register - 创建管理员账号
 * - GET /api/admin/auth/profile/:id - 获取管理员信息
 * - POST /api/admin/auth/change-password/:id - 管理员修改密码
 */
@ApiTags('管理后台认证')
@Controller('admin/auth')
export class AdminAuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('/captcha')
  @ApiOperation({
    summary: '[Admin] 获取登录图形验证码',
    description: '获取管理后台登录用的图形验证码，返回验证码图片和Token',
  })
  getAdminCaptcha() {
    return this.authService.generateCaptcha();
  }

  @Post('/login')
  @ApiOperation({
    summary: '[Admin] 管理员登录',
    description: '管理后台登录接口，返回管理员信息和JWT Token',
  })
  adminLogin(@Body() adminLoginDto: AdminLoginDto, @Request() req: any) {
    // 从请求中获取真实IP（支持代理）
    const ip = getClientIP(req);
    return this.authService.adminLogin(adminLoginDto, ip);
  }

  @Post('/register')
  @ApiOperation({
    summary: '[Admin] 创建管理员',
    description: '创建新管理员账号，仅超级管理员可用',
  })
  createAdmin(@Body() createAdminDto: CreateAdminDto) {
    return this.authService.createAdmin(createAdminDto);
  }

  @Get('/profile/:id')
  @ApiOperation({
    summary: '[Admin] 获取管理员信息',
    description: '获取管理员个人资料',
  })
  @ApiParam({ name: 'id', description: '管理员ID' })
  getAdminProfile(@Param('id') id: string) {
    return this.authService.getAdminProfile(id);
  }

  @Post('/change-password/:id')
  @ApiOperation({
    summary: '[Admin] 管理员修改密码',
    description: '管理员修改登录密码',
  })
  @ApiParam({ name: 'id', description: '管理员ID' })
  changeAdminPassword(
    @Param('id') id: string,
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    return this.authService.changeAdminPassword(
      id,
      changePasswordDto.oldPassword,
      changePasswordDto.newPassword,
    );
  }
}
