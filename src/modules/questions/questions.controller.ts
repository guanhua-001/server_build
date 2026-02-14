import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { QuestionsService } from './questions.service';
import { CreateQuestionDto, CreateAnswerDto, QueryQuestionDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BannedUserGuard } from '@/common';

/**
 * 问答管理控制器
 *
 * 接口用途说明:
 * - [Website] GET /questions - 获取问题列表
 * - [Website] GET /questions/tags/popular - 获取热门标签
 * - [Website] GET /questions/:id - 获取问题详情
 * - [Website] POST /questions - 创建问题（需登录）
 * - [Website] GET /questions/my/questions - 获取我的问题（需登录）
 * - [Website] GET /questions/my/answers - 获取我的回答（需登录）
 * - [Website] PUT /questions/:id - 更新问题（需登录）
 * - [Website] DELETE /questions/:id - 删除问题（需登录）
 * - [Website] POST /questions/:id/answers - 添加回答（需登录）
 * - [Website] POST /questions/:id/answers/:answerId/accept - 采纳回答（需登录）
 * - [Website] POST /questions/answers/:answerId/like - 点赞回答
 * - [Admin] GET /questions - 问题管理（内容审核）
 * - [Admin] DELETE /questions/:id - 删除违规问题
 */
@ApiTags('问答管理')
@Controller('/questions')
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  // ==================== Website 前台接口（需登录）====================

  @Post('/web/create')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 创建问题',
    description: '前台用户发布问题，需要登录',
  })
  create(@Request() req, @Body() createQuestionDto: CreateQuestionDto) {
    return this.questionsService.create(req.user.id, createQuestionDto);
  }

  @Get('/web/my/questions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 获取我的问题',
    description: '前台会员中心获取个人发布的问题列表，需要登录',
  })
  getMyQuestions(
    @Request() req,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.questionsService.getMyQuestions(req.user.id, page, limit);
  }

  @Get('/web/my/answers')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 获取我的回答',
    description: '前台会员中心获取个人发布的回答列表，需要登录',
  })
  getMyAnswers(
    @Request() req,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.questionsService.getMyAnswers(req.user.id, page, limit);
  }

  @Put('/web/update/:id')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 更新问题',
    description: '前台用户更新自己的问题，需要登录',
  })
  update(
    @Param('id') id: string,
    @Request() req,
    @Body() updateData: Partial<CreateQuestionDto>,
  ) {
    return this.questionsService.update(id, req.user.id, updateData);
  }

  @Delete('/admin/delete/:id')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website/Admin] 删除问题',
    description: '前台用户删除自己的问题，管理后台可删除违规问题',
  })
  remove(@Param('id') id: string, @Request() req) {
    return this.questionsService.remove(id, req.user.id);
  }

  @Post('/web/:id/answers')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 添加回答',
    description: '前台用户对问题添加回答，需要登录',
  })
  addAnswer(
    @Param('id') id: string,
    @Request() req,
    @Body() createAnswerDto: CreateAnswerDto,
  ) {
    return this.questionsService.addAnswer(id, req.user.id, createAnswerDto);
  }

  @Post('/web/:id/answers/:answerId/accept')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 采纳回答',
    description: '前台问题提问者采纳某个回答，需要登录',
  })
  acceptAnswer(
    @Param('id') id: string,
    @Param('answerId') answerId: string,
    @Request() req,
  ) {
    return this.questionsService.acceptAnswer(id, answerId, req.user.id);
  }

  // ==================== Website 前台接口（公开）====================

  @Get('/list')
  @ApiOperation({
    summary: '[Website/Admin] 获取问题列表',
    description: '前台获取问题列表，管理后台可用于内容审核',
  })
  findAll(@Query() query: QueryQuestionDto) {
    return this.questionsService.findAll(query);
  }

  @Get('/web/tags/popular')
  @ApiOperation({
    summary: '[Website] 获取热门标签',
    description: '前台获取热门问题标签',
  })
  getPopularTags(@Query('limit') limit?: number) {
    return this.questionsService.getPopularTags(limit);
  }

  @Get('/web/detail/:id')
  @ApiOperation({
    summary: '[Website] 获取问题详情',
    description: '前台获取问题详细内容和回答',
  })
  findOne(@Param('id') id: string) {
    return this.questionsService.findOne(id);
  }

  @Post('/web/answers/:answerId/like')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 点赞回答',
    description: '前台用户对回答点赞',
  })
  likeAnswer(@Request() req, @Param('answerId') answerId: string) {
    return this.questionsService.likeAnswer(answerId, req.user.id);
  }
}
