import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  Put,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { PostsService } from './posts.service';
import { CreatePostDto, CreateCommentDto, QueryPostDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BannedUserGuard } from '@/common';

/**
 * 社区帖子控制器
 *
 * 接口用途说明:
 * - [Website] GET /posts - 获取帖子列表
 * - [Website] GET /posts/latest - 获取最新帖子
 * - [Website] GET /posts/hot-topics - 获取热门话题
 * - [Website] GET /posts/community/stats - 获取社区统计数据
 * - [Website] GET /posts/categories/list - 获取帖子分类列表
 * - [Website] GET /posts/:id - 获取帖子详情
 * - [Website] POST /posts - 发布帖子（需登录）
 * - [Website] PATCH /posts/:id - 更新帖子（需登录）
 * - [Website] DELETE /posts/:id - 删除帖子（需登录）
 * - [Website] POST /posts/:id/like - 点赞帖子
 * - [Website] POST /posts/:id/comments - 发表评论（需登录）
 * - [Admin] GET /posts - 帖子管理（内容审核）
 * - [Admin] DELETE /posts/:id - 删除违规帖子
 */
@ApiTags('社区帖子')
@Controller('/posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  // ==================== Website 前台接口 ====================

  @Post('/web/create')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 发布帖子',
    description: '前台网站用户发布帖子，需要登录',
  })
  create(@Request() req, @Body() createPostDto: CreatePostDto) {
    return this.postsService.create({
      ...createPostDto,
      authorId: req.user.id,
    });
  }

  @Get('/web/list')
  @ApiOperation({
    summary: '[Website/Admin] 获取帖子列表',
    description: '前台社区页面获取帖子列表，管理后台可用于内容审核',
  })
  findAll(@Query() query: QueryPostDto) {
    return this.postsService.findAll(query);
  }

  @Get('/web/latest')
  @ApiOperation({
    summary: '[Website] 获取最新帖子',
    description: '前台首页展示最新帖子',
  })
  getLatestPosts(@Query('limit') limit?: string) {
    return this.postsService.getLatestPosts(limit ? parseInt(limit, 10) : 3);
  }

  @Get('/web/hot-topics')
  @ApiOperation({
    summary: '[Website] 获取热门话题',
    description: '前台社区页面展示热门话题',
  })
  getHotTopics(@Query('limit') limit?: string) {
    return this.postsService.getHotTopics(limit ? parseInt(limit, 10) : 5);
  }

  @Get('/web/community/stats')
  @ApiOperation({
    summary: '[Website] 获取社区统计数据',
    description: '前台社区页面展示统计数据（总帖子、活跃用户、今日发帖等）',
  })
  getCommunityStats() {
    return this.postsService.getCommunityStats();
  }

  @Get('/web/categories/list')
  @ApiOperation({
    summary: '[Website] 获取帖子分类列表',
    description: '前台社区页面获取帖子分类选项',
  })
  getCategories() {
    return this.postsService.getCategories();
  }

  @Get('/web/tags')
  @ApiOperation({
    summary: '[Website] 获取可用话题标签',
    description: '前台发帖时选择的话题标签列表',
  })
  getAvailableTags() {
    return this.postsService.getAvailableTags();
  }

  @Post('/admin/sync-hot-topics')
  @ApiOperation({
    summary: '[Admin] 同步热门话题统计',
    description: '根据帖子标签自动更新热门话题的讨论数量',
  })
  syncHotTopics() {
    return this.postsService.syncHotTopicsFromPosts();
  }

  @Get('/web/detail/:id')
  @ApiOperation({
    summary: '[Website] 获取帖子详情',
    description: '前台获取帖子详细内容和评论',
  })
  @ApiParam({ name: 'id', description: '帖子ID' })
  findOne(@Param('id') id: string) {
    return this.postsService.findOne(id);
  }

  @Put('/web/update/:id')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 更新帖子',
    description: '前台用户更新自己的帖子，需要登录',
  })
  @ApiParam({ name: 'id', description: '帖子ID' })
  update(
    @Param('id') id: string,
    @Body() updatePostDto: Partial<CreatePostDto>,
  ) {
    return this.postsService.update(id, updatePostDto);
  }

  @Delete('/admin/delete/:id')
  @ApiOperation({
    summary: '[Website/Admin] 删除帖子',
    description: '前台用户删除自己的帖子，管理后台可删除违规帖子',
  })
  @ApiParam({ name: 'id', description: '帖子ID' })
  remove(@Param('id') id: string) {
    return this.postsService.remove(id);
  }

  @Post('/web/:id/like')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 点赞帖子',
    description: '前台用户对帖子点赞',
  })
  @ApiParam({ name: 'id', description: '帖子ID' })
  likePost(@Request() req, @Param('id') id: string) {
    return this.postsService.likePost(id, req.user.id);
  }

  @Post('/web/comments/:id/like')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 点赞评论',
    description: '前台用户对评论点赞',
  })
  @ApiParam({ name: 'id', description: '评论ID' })
  likeComment(@Request() req, @Param('id') id: string) {
    return this.postsService.likeComment(req.user.id, id);
  }

  @Post('/web/create/:id/comments')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 发表评论',
    description: '前台用户对帖子发表评论，需要登录',
  })
  @ApiParam({ name: 'id', description: '帖子ID' })
  addComment(
    @Request() req,
    @Param('id') id: string,
    @Body() createCommentDto: CreateCommentDto,
  ) {
    return this.postsService.addComment(id, {
      ...createCommentDto,
      authorId: req.user.id,
    });
  }
}
