import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Query,
  Put,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CreateUserDto, UpdateUserDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BannedUserGuard } from '@/common';

/**
 * 用户管理控制器
 *
 * 接口用途说明:
 * - [Website] GET /users/:id - 获取用户详情
 * - [Website] GET /users/:id/stats - 获取用户统计信息
 * - [Website] PATCH /users/:id - 更新用户信息
 * - [Admin] POST /users - 创建用户
 * - [Admin] GET /users - 获取用户列表（会员管理）
 * - [Admin] DELETE /users/:id - 删除用户
 */
@ApiTags('用户管理')
@Controller('/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ==================== Admin 管理接口 ====================

  @Post('/web/create/user')
  @ApiOperation({
    summary: '[Admin] 创建用户',
    description: '管理后台创建用户账号，需要管理员权限',
  })
  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get('/web/user/list')
  @ApiOperation({
    summary: '[Admin] 获取用户列表',
    description: '管理后台获取会员列表，需要管理员权限',
  })
  @ApiQuery({ name: 'page', required: false, description: '页码', example: 1 })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: '每页数量',
    example: 10,
  })
  findAll(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.usersService.findAll(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Delete('/admin/delete/user/:id')
  @ApiOperation({
    summary: '[Admin] 删除用户',
    description: '管理后台删除用户账号，需要管理员权限',
  })
  @ApiParam({ name: 'id', description: '用户ID' })
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }

  // ==================== Website 前台接口 ====================

  @Get('/web/user/:id')
  @ApiOperation({
    summary: '[Website] 获取用户详情',
    description: '前台网站获取用户个人资料',
  })
  @ApiParam({ name: 'id', description: '用户ID' })
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Get('/web/user/:id/stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 获取用户统计信息',
    description: '前台网站会员中心显示用户统计数据，需要登录',
  })
  @ApiParam({ name: 'id', description: '用户ID' })
  getUserStats(@Param('id') id: string, @Request() req) {
    return this.usersService.getUserStats(id, req.user.id);
  }

  @Put('/web/user/update/:id')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 更新用户信息',
    description: '前台网站用户修改个人资料，需要登录',
  })
  @ApiParam({ name: 'id', description: '用户ID' })
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto, @Request() req) {
    // 只能修改自己的信息
    if (id !== req.user.id) {
      throw new ForbiddenException('无权修改其他用户信息');
    }
    return this.usersService.update(id, updateUserDto);
  }

}
