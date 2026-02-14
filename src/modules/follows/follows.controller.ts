import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FollowsService } from './follows.service';
import { QueryFollowDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

/**
 * 关注管理控制器
 *
 * 接口用途说明（全部为Website前台接口）:
 * - [Website] POST /follows/:userId - 关注用户（需登录）
 * - [Website] DELETE /follows/:userId - 取消关注（需登录）
 * - [Website] GET /follows/following - 获取我关注的人（需登录）
 * - [Website] GET /follows/followers - 获取我的粉丝（需登录）
 * - [Website] GET /follows/mutual - 获取互相关注的用户（需登录）
 * - [Website] GET /follows/stats - 获取关注统计（需登录）
 * - [Website] GET /follows/check/:userId - 检查是否已关注（需登录）
 * - [Website] GET /follows/user/:userId/following - 获取某用户关注的人
 * - [Website] GET /follows/user/:userId/followers - 获取某用户的粉丝
 */
@ApiTags('关注管理')
@Controller('/web/follows')
export class FollowsController {
  constructor(private readonly followsService: FollowsService) {}

  // ==================== Website 前台接口（需登录）====================

  @Post('/update/:userId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 关注用户',
    description: '前台用户关注其他用户，需要登录',
  })
  follow(@Request() req, @Param('userId') userId: string) {
    return this.followsService.follow(req.user.id, userId);
  }

  @Delete('/delete/:userId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 取消关注',
    description: '前台用户取消关注，需要登录',
  })
  unfollow(@Request() req, @Param('userId') userId: string) {
    return this.followsService.unfollow(req.user.id, userId);
  }

  @Get('/list')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 获取我关注的人',
    description: '前台会员中心获取关注列表，需要登录',
  })
  getFollowing(@Request() req, @Query() query: QueryFollowDto) {
    return this.followsService.getFollowing(req.user.id, query);
  }

  @Get('/followers/list')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 获取我的粉丝',
    description: '前台会员中心获取粉丝列表，需要登录',
  })
  getFollowers(@Request() req, @Query() query: QueryFollowDto) {
    return this.followsService.getFollowers(req.user.id, query);
  }

  @Get('/mutual')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 获取互相关注的用户',
    description: '前台会员中心获取互关好友列表，需要登录',
  })
  getMutualFollows(@Request() req, @Query() query: QueryFollowDto) {
    return this.followsService.getMutualFollows(req.user.id, query);
  }

  @Get('/stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 获取关注统计',
    description: '前台会员中心获取关注和粉丝数量统计，需要登录',
  })
  getStats(@Request() req) {
    return this.followsService.getStats(req.user.id);
  }

  @Get('/check/:userId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 检查是否已关注',
    description: '前台检查当前用户是否已关注目标用户，需要登录',
  })
  isFollowing(@Request() req, @Param('userId') userId: string) {
    return this.followsService.isFollowing(req.user.id, userId);
  }

  // ==================== Website 前台接口（公开）====================

  @Get('/user/:userId/following')
  @ApiOperation({
    summary: '[Website] 获取某用户关注的人',
    description: '前台获取指定用户的关注列表（公开）',
  })
  getUserFollowing(
    @Param('userId') userId: string,
    @Query() query: QueryFollowDto,
  ) {
    return this.followsService.getFollowing(userId, query);
  }

  @Get('/user/:userId/followers')
  @ApiOperation({
    summary: '[Website] 获取某用户的粉丝',
    description: '前台获取指定用户的粉丝列表（公开）',
  })
  getUserFollowers(
    @Param('userId') userId: string,
    @Query() query: QueryFollowDto,
  ) {
    return this.followsService.getFollowers(userId, query);
  }
}
