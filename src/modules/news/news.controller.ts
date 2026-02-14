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
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { NewsService } from './news.service';
import { CreateNewsDto, QueryNewsDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BannedUserGuard } from '@/common';

/**
 * 行业资讯资讯控制器
 *
 * 接口用途说明:
 * - [Website] GET /news - 获取行业资讯列表
 * - [Website] GET /news/featured - 获取焦点行业资讯
 * - [Website] GET /news/categories - 获取行业资讯分类列表
 * - [Website] GET /news/:id - 获取行业资讯详情
 * - [Admin] POST /news - 创建行业资讯
 * - [Admin] PATCH /news/:id - 更新行业资讯
 * - [Admin] DELETE /news/:id - 删除行业资讯
 */
@ApiTags('资讯')
@Controller('/news')
export class NewsController {
  constructor(private readonly newsService: NewsService) {}

  // ==================== Website 前台接口（需登录）====================

  @Post('/web/create')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 创建行业资讯',
    description: '前台用户发布行业资讯资讯，需要登录，自动绑定当前登录用户为作者',
  })
  createWeb(@Request() req, @Body() createNewsDto: CreateNewsDto) {
    return this.newsService.create(req.user.id, createNewsDto);
  }

  // ==================== Admin 管理接口 ====================

  @Post('/admin/create')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Admin] 创建行业资讯',
    description: '管理后台创建行业资讯资讯，需要管理员权限，自动绑定当前登录用户为作者',
  })
  create(@Request() req, @Body() createNewsDto: CreateNewsDto) {
    return this.newsService.create(req.user.id, createNewsDto);
  }

  @Put('/admin/update/:id')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Admin] 更新行业资讯',
    description: '管理后台更新行业资讯资讯，需要管理员权限',
  })
  @ApiParam({ name: 'id', description: '行业资讯ID' })
  update(
    @Param('id') id: string,
    @Body() updateNewsDto: Partial<CreateNewsDto>,
  ) {
    return this.newsService.update(id, updateNewsDto);
  }

  @Delete('/admin/delete/:id')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Admin] 删除行业资讯',
    description: '管理后台删除行业资讯资讯，需要管理员权限',
  })
  @ApiParam({ name: 'id', description: '行业资讯ID' })
  remove(@Param('id') id: string) {
    return this.newsService.remove(id);
  }

  // ==================== Website 前台接口 ====================

  @Get('/web/list')
  @ApiOperation({
    summary: '[Website] 获取行业资讯列表',
    description: '前台网站获取行业资讯列表，支持分类筛选和分页',
  })
  findAll(@Query() query: QueryNewsDto) {
    return this.newsService.findAll(query);
  }

  @Get('/web/featured')
  @ApiOperation({
    summary: '[Website] 获取焦点行业资讯',
    description: '前台网站获取置顶焦点行业资讯',
  })
  getFeaturedNews() {
    return this.newsService.getFeaturedNews();
  }

  @Get('/web/categories')
  @ApiOperation({
    summary: '[Website] 获取行业资讯分类列表',
    description: '前台网站获取行业资讯分类选项',
  })
  getCategories() {
    return this.newsService.getCategories();
  }

  @Get('/web/my/news')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 获取我的行业资讯',
    description: '前台会员中心获取个人发布的行业资讯列表，需要登录',
  })
  getMyNews(
    @Request() req,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.newsService.getMyNews(req.user.id, page, limit);
  }

  @Delete('/web/my/news/:id')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 删除我的行业资讯',
    description: '前台会员中心删除个人发布的行业资讯，需要登录',
  })
  @ApiParam({ name: 'id', description: '行业资讯ID' })
  removeMyNews(@Request() req, @Param('id') id: string) {
    return this.newsService.removeMyNews(id, req.user.id);
  }

  // 注意：参数化路由必须放在所有具体路由之后
  // 使用 /web/detail/:id 避免与 /web/my/news 冲突
  @Get('/web/detail/:id')
  @ApiOperation({
    summary: '[Website] 获取行业资讯详情',
    description: '前台网站获取行业资讯详细内容',
  })
  @ApiParam({ name: 'id', description: '行业资讯ID' })
  findOne(@Param('id') id: string) {
    return this.newsService.findOne(id);
  }
}
