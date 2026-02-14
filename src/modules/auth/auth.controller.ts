import { Controller, Post, Body, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto, ChangePasswordDto } from './dto';
import { CreateUserDto } from '../users/dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

/**
 * Website 用户认证控制器
 *
 * 所有接口前缀: /api/page/auth
 *
 * 接口列表:
 * - POST /api/web/auth/login - 用户登录
 * - POST /api/web/auth/register - 用户注册
 * - GET /api/web/auth/profile/:id - 获取用户信息
 * - POST /api/web/auth/change-password/:id - 用户修改密码
 */
@ApiTags('用户认证')
@Controller('/web/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('/captcha')
  @ApiOperation({
    summary: '[Website] 获取登录图形验证码',
    description: '获取登录用的图形验证码，返回验证码图片和Token',
  })
  getCaptcha() {
    return this.authService.generateCaptcha();
  }

  @Post('/login')
  @ApiOperation({
    summary: '[Website] 用户登录',
    description: '前台网站用户登录接口，返回用户信息和JWT Token',
  })
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('/register')
  @ApiOperation({
    summary: '[Website] 用户注册',
    description: '前台网站新用户注册接口',
  })
  register(@Body() createUserDto: CreateUserDto) {
    return this.authService.register(createUserDto);
  }

  @Get('/profile/:id')
  @ApiOperation({
    summary: '[Website] 获取用户信息',
    description: '前台网站获取当前登录用户资料',
  })
  @ApiParam({ name: 'id', description: '用户ID' })
  getProfile(@Param('id') id: string) {
    return this.authService.getProfile(id);
  }

  @Post('/change-password/:id')
  @ApiOperation({
    summary: '[Website] 修改密码',
    description: '前台网站用户修改登录密码',
  })
  @ApiParam({ name: 'id', description: '用户ID' })
  changePassword(
    @Param('id') id: string,
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(id, changePasswordDto);
  }

  @Post('/forgot-password')
  @ApiOperation({
    summary: '[Website] 发送重置密码验证码',
    description: '根据注册邮箱发送重置密码验证码，仅对已注册用户发送。',
  })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  @Post('/reset-password')
  @ApiOperation({
    summary: '[Website] 重置密码',
    description: '使用验证码重置密码，需要提供邮箱、验证码和新密码。',
  })
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.email, dto.code, dto.newPassword);
  }
}
