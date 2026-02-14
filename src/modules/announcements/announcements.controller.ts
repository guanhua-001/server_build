import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import { AnnouncementsService } from './announcements.service';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';

/**
 * 公告管理控制器
 *
 * 接口用途说明:
 * - [Website] GET /announcements - 获取公告列表
 * - [Website] GET /announcements/latest - 获取最新公告
 * - [Website] GET /announcements/:id - 获取公告详情
 * - [Admin] POST /announcements - 创建公告
 * - [Admin] PATCH /announcements/:id - 更新公告
 * - [Admin] DELETE /announcements/:id - 删除公告
 */
@ApiTags('公告管理')
@Controller('/announcements')
export class AnnouncementsController {
  constructor(private readonly announcementsService: AnnouncementsService) {}

  // ==================== Admin 管理接口 ====================

  @Post('/admin/create')
  @ApiOperation({
    summary: '[Admin] 创建公告',
    description: '管理后台创建公告，需要管理员权限',
  })
  create(@Body() createAnnouncementDto: CreateAnnouncementDto) {
    return this.announcementsService.create(createAnnouncementDto);
  }

  @Put('/admin/update/:id')
  @ApiOperation({
    summary: '[Admin] 更新公告',
    description: '管理后台更新公告，需要管理员权限',
  })
  @ApiParam({ name: 'id', description: '公告ID' })
  update(
    @Param('id') id: string,
    @Body() updateAnnouncementDto: Partial<CreateAnnouncementDto>,
  ) {
    return this.announcementsService.update(id, updateAnnouncementDto);
  }

  @Delete('/admin/delete/:id')
  @ApiOperation({
    summary: '[Admin] 删除公告',
    description: '管理后台删除公告，需要管理员权限',
  })
  @ApiParam({ name: 'id', description: '公告ID' })
  remove(@Param('id') id: string) {
    return this.announcementsService.remove(id);
  }

  // ==================== Website 页面接口 ====================

  @Get('/web/list')
  @ApiOperation({
    summary: '[Website] 获取公告列表',
    description: '前台网站获取公告列表，支持分页',
  })
  @ApiQuery({ name: 'page', required: false, description: '页码' })
  @ApiQuery({ name: 'limit', required: false, description: '每页数量' })
  findAll(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.announcementsService.findAll(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Get('/web/latest/list')
  @ApiOperation({
    summary: '[Website] 获取最新公告',
    description: '前台网站首页展示最新公告',
  })
  getLatestAnnouncements(@Query('limit') limit?: string) {
    return this.announcementsService.getLatestAnnouncements(
      limit ? parseInt(limit, 10) : 3,
    );
  }

  @Get('/web/detail/:id')
  @ApiOperation({
    summary: '[Website] 获取公告详情',
    description: '前台网站获取公告详细内容',
  })
  @ApiParam({ name: 'id', description: '公告ID' })
  findOne(@Param('id') id: string) {
    return this.announcementsService.findOne(id);
  }

  @Get('/admin/detail/:id')
  @ApiOperation({
    summary: '[Admin] 获取公告详情',
    description: '管理后台获取公告详细内容，包含机构信息',
  })
  @ApiParam({ name: 'id', description: '公告ID' })
  getAdminDetail(@Param('id') id: string) {
    return this.announcementsService.findOne(id);
  }

  @Get('/detail/:id')
  @ApiOperation({
    summary: '[Admin] 获取公告详情（简化路径）',
    description: '管理后台获取公告详细内容，包含机构信息',
  })
  @ApiParam({ name: 'id', description: '公告ID' })
  getDetail(@Param('id') id: string) {
    return this.announcementsService.findOne(id);
  }
}
