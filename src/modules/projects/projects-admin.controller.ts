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
import { ApiTags, ApiOperation, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { QueryProjectDto, AuditProjectDto, QueryProjectClaimDto, AuditClaimDto } from '../admin/dto/query-project.dto';

/**
 * 项目需求管理控制器（Admin）
 * 
 * 职责说明：
 * - 项目由前端用户通过 /web/projects/submit 提交创建
 * - 管理员负责审核、上架、下架、编辑、删除等操作
 * - 所有接口需要管理员权限
 * 
 * 接口列表：
 * - GET  /admin/projects/list     - 获取所有项目列表（含待审核）
 * - GET  /admin/projects/pending  - 获取待审核项目列表
 * - GET  /admin/projects/:id      - 获取项目详情
 * - PUT  /admin/projects/:id      - 更新项目信息
 * - DELETE /admin/projects/:id    - 删除项目
 * - POST /admin/projects/:id/audit    - 审核项目
 * - POST /admin/projects/:id/approve  - 上架项目
 * - POST /admin/projects/:id/deactivate - 下架项目
 * - GET  /admin/projects/claims/list  - 获取项目认领列表
 * - POST /admin/projects/claims/:id/audit - 审核项目认领
 */
@ApiTags('项目需求管理（管理后台）')
@Controller('/admin/projects')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ProjectsAdminController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get('list')
  @ApiOperation({
    summary: '[Admin] 获取项目需求列表',
    description: '管理后台获取项目需求列表，支持分页、关键词搜索和状态筛选',
  })
  findAll(@Query() query: QueryProjectDto) {
    return this.projectsService.getProjectList(query);
  }

  @Get('pending')
  @ApiOperation({
    summary: '[Admin] 获取待审核项目需求列表',
    description: '管理后台获取待审核的项目需求（包含 PENDING 和 REJECTED 状态，被拒绝的项目可以重新提交审核）',
  })
  findPending(@Query() query: QueryProjectDto) {
    return this.projectsService.getPendingProjects(query);
  }

  @Put(':id')
  @ApiOperation({
    summary: '[Admin] 更新项目需求',
    description: '管理后台更新项目需求',
  })
  @ApiParam({ name: 'id', description: '项目ID' })
  update(
    @Param('id') id: string,
    @Body() updateProjectDto: Partial<CreateProjectDto>,
  ) {
    return this.projectsService.update(id, updateProjectDto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: '[Admin] 删除项目需求',
    description: '管理后台删除项目需求',
  })
  @ApiParam({ name: 'id', description: '项目ID' })
  remove(@Param('id') id: string) {
    return this.projectsService.remove(id);
  }

  @Post(':id/audit')
  @ApiOperation({
    summary: '[Admin] 审核项目需求',
    description: '审核通过或拒绝项目需求，支持保存审核失败原因',
  })
  @ApiParam({ name: 'id', description: '项目ID' })
  audit(
    @Param('id') id: string,
    @Body() dto: AuditProjectDto,
    @Request() req: any,
  ) {
    return this.projectsService.auditProject(id, dto, req.user?.id);
  }

  @Post(':id/approve')
  @ApiOperation({
    summary: '[Admin] 审核通过（上架）',
    description: '审核通过项目需求，使其在前台显示',
  })
  @ApiParam({ name: 'id', description: '项目ID' })
  approve(@Param('id') id: string) {
    return this.projectsService.approve(id);
  }

  @Post(':id/deactivate')
  @ApiOperation({
    summary: '[Admin] 下架',
    description: '下架项目需求，使其不在前台显示',
  })
  @ApiParam({ name: 'id', description: '项目ID' })
  deactivate(@Param('id') id: string) {
    return this.projectsService.deactivate(id);
  }

  @Get(':id')
  @ApiOperation({
    summary: '[Admin] 获取项目需求详情',
    description: '管理后台获取项目需求详细信息',
  })
  @ApiParam({ name: 'id', description: '项目ID' })
  findOne(@Param('id') id: string) {
    return this.projectsService.findOne(id);
  }

  // ==================== 项目认领管理 ====================

  @Get('claims/list')
  @ApiOperation({
    summary: '[Admin] 获取项目认领列表',
    description: '管理后台获取项目认领申请列表',
  })
  getProjectClaimList(@Query() query: QueryProjectClaimDto) {
    return this.projectsService.getProjectClaimList(query);
  }

  @Post('claims/:id/audit')
  @ApiOperation({
    summary: '[Admin] 审核项目认领',
    description: '管理后台审核项目认领申请，可通过或拒绝',
  })
  @ApiParam({ name: 'id', description: '认领记录ID' })
  auditProjectClaim(
    @Param('id') id: string,
    @Body() dto: AuditClaimDto,
    @Request() req: any,
  ) {
    return this.projectsService.auditProjectClaim(id, dto, req.user?.id);
  }
}

