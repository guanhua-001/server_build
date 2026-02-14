import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

/**
 * 项目控制器（前台）
 *
 * 职责说明：
 * - 用户提交项目需求（需要登录，自动绑定用户ID和类型）
 * - 查看已上架的项目列表和详情（无需登录）
 * - 提交的项目默认为待审核状态，需管理员审核后才能在列表中显示
 *
 * 接口列表:
 * - POST /web/projects/submit  - 用户提交项目需求（需登录，自动绑定用户信息）
 * - GET  /web/projects         - 获取已上架项目列表（isActive=true）
 * - GET  /web/projects/home    - 获取首页项目
 * - GET  /web/projects/:id     - 获取项目详情
 */
@ApiTags('项目（前台）')
@Controller('/web/projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  // ==================== Website 前台接口 ====================

  @Post('submit')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 提交项目需求（需登录）',
    description: '用户提交项目需求信息，包含项目基本信息、期望要求、联系方式和附件。需要登录，会自动绑定用户ID和用户类型。',
  })
  submitProject(
    @Body() createProjectDto: CreateProjectDto,
    @Request() req: any,
  ) {
    // 项目提交时，默认设置为待审核状态（PENDING），需要管理员审核
    // 绑定提交用户的 ID 和类型
    return this.projectsService.create({
      ...createProjectDto,
      isActive: false,
      title: createProjectDto.title || '项目需求',
      sponsorId: req.user?.id,
      submitterType: req.user?.userType || 'USER',
    }, 'PENDING'); // 传递状态参数
  }

  @Get('list')
  @ApiOperation({
    summary: '[Website] 获取项目列表',
    description: '前台网站获取项目列表，支持分页',
  })
  @ApiQuery({ name: 'page', required: false, description: '页码' })
  @ApiQuery({ name: 'limit', required: false, description: '每页数量' })
  findAll(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.projectsService.findAll(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Get('home')
  @ApiOperation({
    summary: '[Website] 获取首页项目',
    description: '前台网站首页展示项目',
  })
  getHomeProjects(@Query('limit') limit?: string) {
    return this.projectsService.getHomeProjects(
      limit ? parseInt(limit, 10) : 3,
    );
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 获取我的项目列表（需登录）',
    description: '获取当前用户发布的项目列表，支持分页',
  })
  @ApiQuery({ name: 'page', required: false, description: '页码' })
  @ApiQuery({ name: 'limit', required: false, description: '每页数量' })
  getMyProjects(
    @Request() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.projectsService.findMyProjects(
      req.user?.id,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Post('update/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 更新项目（需登录）',
    description: '用户更新自己发布的项目，可以更新待审核、审核失败、已通过或已发布的项目。编辑已通过或已发布的项目后需要重新提交审核。',
  })
  @ApiParam({ name: 'id', description: '项目ID' })
  updateProject(
    @Param('id') id: string,
    @Body() updateProjectDto: CreateProjectDto,
    @Request() req: any,
  ) {
    return this.projectsService.updateMyProject(
      id,
      req.user?.id,
      updateProjectDto,
    );
  }

  @Get(':id')
  @ApiOperation({
    summary: '[Website] 获取项目详情',
    description: '前台网站获取项目详细信息',
  })
  @ApiParam({ name: 'id', description: '项目ID' })
  findOne(@Param('id') id: string) {
    return this.projectsService.findOne(id);
  }
}

