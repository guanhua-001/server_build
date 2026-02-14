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
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AnnouncementsService } from './announcements.service';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

/**
 * 公告管理控制器 (Admin)
 *
 * 所有接口使用 /admin/announcements 前缀
 */
@ApiTags('公告管理 (Admin)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('/admin/announcements')
export class AnnouncementsAdminController {
  constructor(private readonly announcementsService: AnnouncementsService) {}

  @Get('/list')
  @ApiOperation({
    summary: '获取公告列表',
    description: '管理后台获取公告列表，支持分页',
  })
  @ApiQuery({ name: 'page', required: false, description: '页码' })
  @ApiQuery({ name: 'limit', required: false, description: '每页数量' })
  findAll(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.announcementsService.findAll(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Get('/detail/:id')
  @ApiOperation({
    summary: '获取公告详情（详细路径）',
    description: '管理后台获取公告详细内容，包含机构信息',
  })
  @ApiParam({ name: 'id', description: '公告ID' })
  getDetail(@Param('id') id: string) {
    return this.announcementsService.findOne(id);
  }

  @Get('/:id')
  @ApiOperation({
    summary: '获取公告详情',
    description: '管理后台获取公告详细内容',
  })
  @ApiParam({ name: 'id', description: '公告ID' })
  findOne(@Param('id') id: string) {
    return this.announcementsService.findOne(id);
  }

  @Post('/create')
  @ApiOperation({
    summary: '创建公告',
    description: '管理后台创建公告',
  })
  create(@Body() createAnnouncementDto: CreateAnnouncementDto) {
    return this.announcementsService.create(createAnnouncementDto);
  }

  @Put('/update/:id')
  @ApiOperation({
    summary: '更新公告',
    description: '管理后台更新公告',
  })
  @ApiParam({ name: 'id', description: '公告ID' })
  update(
    @Param('id') id: string,
    @Body() updateAnnouncementDto: Partial<CreateAnnouncementDto>,
  ) {
    return this.announcementsService.update(id, updateAnnouncementDto);
  }

  @Delete('/delete/:id')
  @ApiOperation({
    summary: '删除公告',
    description: '管理后台删除公告',
  })
  @ApiParam({ name: 'id', description: '公告ID' })
  remove(@Param('id') id: string) {
    return this.announcementsService.remove(id);
  }
}
