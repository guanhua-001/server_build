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
import { MessagesService } from './messages.service';
import { CreateMessageDto, QueryMessageDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

/**
 * 消息管理控制器
 *
 * 接口用途说明（全部为Website前台接口，需要登录）:
 * - [Website] POST /messages - 发送私信
 * - [Website] GET /messages/conversations - 获取对话列表
 * - [Website] GET /messages/conversations/:userId - 获取与某用户的对话
 * - [Website] GET /messages/unread/count - 获取未读消息数
 * - [Website] POST /messages/:id/read - 标记消息为已读
 * - [Website] POST /messages/conversations/:userId/read-all - 标记与某用户的所有消息为已读
 * - [Website] DELETE /messages/:id - 删除消息
 */
@ApiTags('消息管理')
@Controller('/web/messages')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  // ==================== Website 前台接口（需登录）====================

  @Post('/send')
  @ApiOperation({
    summary: '[Website] 发送消息',
    description: '前台用户发送私信给其他用户，需要登录',
  })
  send(@Request() req, @Body() createMessageDto: CreateMessageDto) {
    return this.messagesService.send(req.user.id, createMessageDto);
  }

  @Get('/conversations')
  @ApiOperation({
    summary: '[Website] 获取对话列表',
    description: '前台会员中心获取所有私信对话列表，需要登录',
  })
  getConversations(@Request() req) {
    return this.messagesService.getConversations(req.user.id);
  }

  @Get('/conversations/:userId')
  @ApiOperation({
    summary: '[Website] 获取与某用户的对话',
    description: '前台获取与指定用户的私信对话详情，需要登录',
  })
  getConversation(
    @Request() req,
    @Param('userId') userId: string,
    @Query() query: QueryMessageDto,
  ) {
    return this.messagesService.getConversation(req.user.id, userId, query);
  }

  @Get('/unread/count')
  @ApiOperation({
    summary: '[Website] 获取未读消息数',
    description: '前台获取未读私信数量，用于消息提醒，需要登录',
  })
  getUnreadCount(@Request() req) {
    return this.messagesService.getUnreadCount(req.user.id);
  }

  @Post('/:id/read')
  @ApiOperation({
    summary: '[Website] 标记消息为已读',
    description: '前台标记单条消息为已读状态，需要登录',
  })
  markAsRead(@Request() req, @Param('id') id: string) {
    return this.messagesService.markAsRead(req.user.id, id);
  }

  @Post('/conversations/:userId/read-all')
  @ApiOperation({
    summary: '[Website] 标记与某用户的所有消息为已读',
    description: '前台一键已读与指定用户的所有消息，需要登录',
  })
  markAllAsRead(@Request() req, @Param('userId') userId: string) {
    return this.messagesService.markAllAsRead(req.user.id, userId);
  }

  @Delete('/delete/:id')
  @ApiOperation({
    summary: '[Website] 删除消息',
    description: '前台删除私信消息，需要登录',
  })
  delete(@Request() req, @Param('id') id: string) {
    return this.messagesService.delete(req.user.id, id);
  }
}
