import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Delete,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { NewsService } from './news.service';
import { CreateNewsDto, QueryNewsDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BannedUserGuard } from '@/common';

/**
 * 行业资讯管理控制器 (Admin)
 *
 * 所有接口使用 /admin/news 前缀
 */
@ApiTags('行业资讯管理 (Admin)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, BannedUserGuard)
@Controller('/admin/news')
export class NewsAdminController {
  constructor(private readonly newsService: NewsService) {}

  @Get('/list')
  @ApiOperation({
    summary: '获取行业资讯列表',
    description: '管理后台获取行业资讯列表，支持分类筛选和分页',
  })
  findAll(@Query() query: QueryNewsDto) {
    return this.newsService.findAll(query);
  }

  @Get('/categories')
  @ApiOperation({
    summary: '获取行业资讯分类列表',
    description: '获取行业资讯分类选项',
  })
  getCategories() {
    return this.newsService.getCategories();
  }

  @Get('/:id')
  @ApiOperation({
    summary: '获取行业资讯详情',
    description: '管理后台获取行业资讯详细内容',
  })
  @ApiParam({ name: 'id', description: '行业资讯ID' })
  findOne(@Param('id') id: string) {
    return this.newsService.findOne(id);
  }

  @Post('/create')
  @ApiOperation({
    summary: '创建行业资讯',
    description: '管理后台创建行业资讯资讯，自动关联当前登录的管理员账号，默认发布',
  })
  create(@Request() req, @Body() createNewsDto: CreateNewsDto) {
    // 管理员创建资讯，关联当前登录的管理员账号，跳过身份证验证，默认发布
    return this.newsService.createByAdmin(req.user.id, createNewsDto);
  }

  @Put('/update/:id')
  @ApiOperation({
    summary: '更新行业资讯',
    description: '管理后台更新行业资讯资讯',
  })
  @ApiParam({ name: 'id', description: '行业资讯ID' })
  update(
    @Param('id') id: string,
    @Body() updateNewsDto: Partial<CreateNewsDto>,
  ) {
    return this.newsService.update(id, updateNewsDto);
  }

  @Delete('/delete/:id')
  @ApiOperation({
    summary: '删除行业资讯',
    description: '管理后台删除行业资讯资讯',
  })
  @ApiParam({ name: 'id', description: '行业资讯ID' })
  remove(@Param('id') id: string) {
    return this.newsService.remove(id);
  }
}
