import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FavoritesService } from './favorites.service';
import { CreateFavoriteDto, QueryFavoriteDto, FavoriteTargetType } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

/**
 * 收藏管理控制器
 *
 * 接口用途说明（全部为Website前台接口，需要登录）:
 * - [Website] POST /favorites - 添加收藏
 * - [Website] GET /favorites - 获取收藏列表
 * - [Website] GET /favorites/stats - 获取收藏统计
 * - [Website] GET /favorites/check/:targetType/:targetId - 检查是否已收藏
 * - [Website] DELETE /favorites/:targetType/:targetId - 取消收藏
 */
@ApiTags('收藏管理')
@Controller('/web/favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  // ==================== Website 前台接口（需登录）====================

  @Post('/create')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 添加收藏',
    description: '前台用户收藏机构、帖子或行业资讯，需要登录',
  })
  create(@Request() req, @Body() createFavoriteDto: CreateFavoriteDto) {
    return this.favoritesService.create(req.user.id, createFavoriteDto);
  }

  @Get('/list')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 获取收藏列表',
    description: '前台会员中心获取收藏列表，支持按类型筛选，需要登录',
  })
  findAll(@Request() req, @Query() query: QueryFavoriteDto) {
    return this.favoritesService.findAll(req.user.id, query);
  }

  @Get('/stats/list')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 获取收藏统计',
    description: '前台会员中心获取各类收藏数量统计，需要登录',
  })
  getStats(@Request() req) {
    return this.favoritesService.getStats(req.user.id);
  }

  @Get('/check/:targetType/:targetId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 检查是否已收藏',
    description: '前台检查当前用户是否已收藏目标内容，需要登录',
  })
  isFavorited(
    @Request() req,
    @Param('targetId') targetId: string,
    @Param('targetType') targetType: FavoriteTargetType,
  ) {
    return this.favoritesService.isFavorited(req.user.id, targetId, targetType);
  }

  @Delete(':targetType/:targetId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 取消收藏',
    description: '前台用户取消收藏，需要登录',
  })
  remove(
    @Request() req,
    @Param('targetId') targetId: string,
    @Param('targetType') targetType: FavoriteTargetType,
  ) {
    return this.favoritesService.remove(req.user.id, targetId, targetType);
  }
}
