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
import { NotificationsService } from './notifications.service';
import { QueryNotificationDto, NotificationType } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

/**
 * 通知管理控制器
 *
 * 接口用途说明（全部为Website前台接口，需要登录）:
 * - [Website] GET /notifications - 获取通知列表
 * - [Website] GET /notifications/unread/count - 获取未读通知数
 * - [Website] POST /notifications/:id/read - 标记通知为已读
 * - [Website] POST /notifications/read-all - 标记所有通知为已读
 * - [Website] DELETE /notifications/:id - 删除通知
 * - [Website] DELETE /notifications/clear-all - 清空所有通知
 */
@ApiTags('通知管理')
@Controller('/web/notifications')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  // ==================== Website 前台接口（需登录）====================

  @Get('/list')
  @ApiOperation({
    summary: '[Website] 获取通知列表',
    description: '前台会员中心获取系统通知列表，需要登录',
  })
  findAll(@Request() req, @Query() query: QueryNotificationDto) {
    return this.notificationsService.findAll(req.user.id, query);
  }

  @Get('/unread/count')
  @ApiOperation({
    summary: '[Website] 获取未读通知数',
    description: '前台获取未读通知数量，用于消息提醒，需要登录',
  })
  getUnreadCount(@Request() req) {
    return this.notificationsService.getUnreadCount(req.user.id);
  }

  @Post('/:id/read')
  @ApiOperation({
    summary: '[Website] 标记通知为已读',
    description: '前台标记单条通知为已读状态，需要登录',
  })
  markAsRead(@Request() req, @Param('id') id: string) {
    return this.notificationsService.markAsRead(req.user.id, id);
  }

  @Post('/update/read-all')
  @ApiOperation({
    summary: '[Website] 标记所有通知为已读',
    description: '前台一键已读所有通知，可按类型筛选，需要登录',
  })
  markAllAsRead(@Request() req, @Query('type') type?: NotificationType) {
    return this.notificationsService.markAllAsRead(req.user.id, type);
  }

  @Delete('/delete/:id')
  @ApiOperation({
    summary: '[Website] 删除通知',
    description: '前台删除单条通知，需要登录',
  })
  delete(@Request() req, @Param('id') id: string) {
    return this.notificationsService.delete(req.user.id, id);
  }

  @Delete('/delete/clear-all')
  @ApiOperation({
    summary: '[Website] 清空所有通知',
    description: '前台清空所有通知，可按类型筛选，需要登录',
  })
  clearAll(@Request() req, @Query('type') type?: NotificationType) {
    return this.notificationsService.clearAll(req.user.id, type);
  }
}
