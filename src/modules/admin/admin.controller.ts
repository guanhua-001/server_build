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
  Put,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { AdminService } from './admin.service';
import {
  QueryMemberDto,
  AuditMemberDto,
  QueryContentAuditDto,
  AuditContentDto,
  QueryCommentDto,
  QueryDockingRecordDto,
  QueryDockingEmailDto,
  UpdateDockingStatusDto,
  SendEmailDto,
  QueryAdminUserDto,
  QueryOperationLogDto,
  QueryApiOperationLogDto,
  QuerySecurityLogDto,
  CreateAdminUserDto,
  UpdateAdminUserDto,
  UpdateClaimNotificationTemplateDto,
  ResendFailedEmailDto,
  QueryEmailTemplateDto,
  CreateEmailTemplateDto,
  UpdateEmailTemplateDto,
} from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RoleService } from '@/modules/role';
import {
  SecurityService,
  SecurityEventType,
  SecuritySeverity,
} from '@/common/services/security.service';
import {
  QueryRoleDto,
  CreateRoleDto,
  UpdateRoleDto,
  AssignMenusDto,
  AssignPermissionsDto,
  ReassignRoleAdminsDto,
} from '../role/dto';
import { MenuService } from '@/modules/menu';

/**
 * 管理后台控制器
 *
 * 所有接口均为 [Admin] 管理后台专用接口，需要管理员权限
 *
 * 会员管理:
 * - GET /admin/members - 获取会员列表
 * - GET /admin/members/pending - 获取待审核会员列表
 * - POST /admin/members/:id/audit - 审核会员
 * - PATCH /admin/members/:id/status - 更新会员状态
 *
 * 内容审核:
 * - GET /admin/content/audit - 获取内容审核列表
 * - POST /admin/content/:type/:id/audit - 审核/下架内容
 *
 * 对接管理:
 * - GET /admin/docking/records - 获取对接记录列表
 * - PATCH /admin/docking/records/:id/status - 更新对接状态
 * - GET /admin/docking/emails - 获取邮件通知列表
 * - POST /admin/docking/emails/send - 发送邮件
 *
 * 系统管理:
 * - GET /admin/system/admins - 获取管理员列表
 * - POST /admin/system/admins - 创建管理员
 * - PATCH /admin/system/admins/:id - 更新管理员
 * - DELETE /admin/system/admins/:id - 删除管理员
 * - GET /admin/system/logs - 获取操作日志
 *
 * 统计数据:
 * - GET /admin/statistics/dashboard - 获取数据大屏统计
 * - GET /admin/statistics/content - 获取内容统计
 */
@ApiTags('Admin 管理后台')
@Controller('/admin')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly roleService: RoleService,
    private readonly menuService: MenuService,
    private readonly securityService: SecurityService,
  ) {}

  // ==================== 会员管理 ====================

  @Get('/members/list')
  @ApiOperation({
    summary: '[Admin] 获取会员列表',
    description: '管理后台获取所有会员列表，支持多条件筛选和分页',
  })
  getMemberList(@Query() query: QueryMemberDto) {
    return this.adminService.getMemberList(query);
  }

  @Get('/members/detail/:id')
  @ApiOperation({
    summary: '[Admin] 获取会员详情',
    description: '管理后台获取指定会员的完整资料（含关联的 CompanyInfo/CroInfo/SmoInfo 等）',
  })
  @ApiParam({ name: 'id', description: '会员ID' })
  getMemberDetail(@Param('id') id: string) {
    return this.adminService.getMemberDetail(id);
  }


  @Get('/members/:id/detail')
  @ApiOperation({
    summary: '[Admin] 获取会员详情（兼容路由）',
    description: '兼容旧版路由：/members/:id/detail（推荐使用 /members/detail/:id）',
  })
  @ApiParam({ name: 'id', description: '会员ID' })
  getMemberDetailCompat(@Param('id') id: string) {
    return this.adminService.getMemberDetail(id);
  }

  @Put('/members/:id/status')
  @ApiOperation({
    summary: '[Admin] 更新会员状态',
    description: '管理后台更新会员状态（启用/禁用/加入黑名单）',
  })
  @ApiParam({ name: 'id', description: '会员ID' })
  updateMemberStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @Request() req,
  ) {
    return this.adminService.updateMemberStatus(id, status, req.user.id);
  }

  // ==================== 评论管理 ====================

  @Get('/comments/list')
  @ApiOperation({
    summary: '[Admin] 获取评论列表',
    description: '管理后台获取评论列表，支持搜索和筛选',
  })
  getCommentList(@Query() query: QueryCommentDto) {
    return this.adminService.getCommentList(query);
  }

  @Delete('/comments/:id')
  @ApiOperation({
    summary: '[Admin] 删除评论',
    description: '管理后台删除违规评论',
  })
  @ApiParam({ name: 'id', description: '评论ID' })
  deleteComment(@Param('id') id: string, @Request() req) {
    return this.adminService.deleteComment(id, req.user.id);
  }

  @Get('/members/pending')
  @ApiOperation({
    summary: '[Admin] 获取待审核会员列表',
    description: '管理后台获取待审核的会员注册申请',
  })
  getPendingMembers(@Query() query: QueryMemberDto) {
    return this.adminService.getPendingMembers(query);
  }

  @Post('/members/:id/audit')
  @ApiOperation({
    summary: '[Admin] 审核会员',
    description: '管理后台审核会员注册申请，可通过或拒绝',
  })
  @ApiParam({ name: 'id', description: '会员ID' })
  auditMember(
    @Param('id') id: string,
    @Body() dto: AuditMemberDto,
    @Request() req,
  ) {
    return this.adminService.auditMember(id, dto, req.user.id);
  }

  // ==================== 内容审核 ====================

  @Get('/content/audit/list')
  @ApiOperation({
    summary: '[Admin] 获取内容审核列表',
    description: '管理后台获取待审核和已审核的内容列表（帖子/文章/问答）',
  })
  getContentAuditList(@Query() query: QueryContentAuditDto) {
    return this.adminService.getContentAuditList(query);
  }

  @Post('/content/:type/:id/audit')
  @ApiOperation({
    summary: '[Admin] 审核/下架内容',
    description: '管理后台审核通过或下架违规内容。下架时状态会变为待审核（PENDING）',
  })
  @ApiParam({
    name: 'type',
    description: '内容类型（POST/QUESTION/COMMENT/NEWS/ANNOUNCEMENT）',
  })
  @ApiParam({ name: 'id', description: '内容ID' })
  auditContent(
    @Param('type') type: string,
    @Param('id') id: string,
    @Body() dto: AuditContentDto,
    @Request() req,
  ) {
    return this.adminService.auditContent(type, id, dto, req.user.id);
  }

  // ==================== 对接管理 ====================

  @Get('/docking/records/list')
  @ApiOperation({
    summary: '[Admin] 获取对接记录列表',
    description: '管理后台获取申办方与研究者的对接记录',
  })
  getDockingRecordList(@Query() query: QueryDockingRecordDto) {
    return this.adminService.getDockingRecordList(query);
  }

  @Put('/docking/records/:id/status')
  @ApiOperation({
    summary: '[Admin] 更新对接状态',
    description: '管理后台更新对接记录的状态',
  })
  @ApiParam({ name: 'id', description: '对接记录ID' })
  updateDockingStatus(
    @Param('id') id: string,
    @Body() dto: UpdateDockingStatusDto,
    @Request() req,
  ) {
    return this.adminService.updateDockingStatus(id, dto, req.user.id);
  }

  @Get('/docking/records/:id/status-history')
  @ApiOperation({
    summary: '[Admin] 获取对接状态历史',
    description: '获取对接记录的状态变更历史（树状结构）',
  })
  @ApiParam({ name: 'id', description: '对接记录ID' })
  getDockingStatusHistory(@Param('id') id: string) {
    return this.adminService.getDockingStatusHistory(id);
  }

  @Get('/docking/emails/list')
  @ApiOperation({
    summary: '[Admin] 获取邮件通知列表',
    description: '管理后台获取对接相关的邮件发送记录',
  })
  getDockingEmailList(@Query() query: QueryDockingEmailDto) {
    return this.adminService.getDockingEmailList(query);
  }

  @Post('/docking/emails/send')
  @ApiOperation({
    summary: '[Admin] 发送邮件',
    description: '管理后台发送对接相关的邮件通知',
  })
  sendEmail(@Body() dto: SendEmailDto, @Request() req) {
    return this.adminService.sendEmail(dto, req.user.id);
  }

  @Post('/docking/emails/:id/resend')
  @ApiOperation({
    summary: '[Admin] 重发失败邮件',
    description: '管理后台重发发送失败的邮件',
  })
  @ApiParam({ name: 'id', description: '邮件ID' })
  resendFailedEmail(
    @Param('id') id: string,
    @Body() dto: ResendFailedEmailDto,
    @Request() req,
  ) {
    return this.adminService.resendFailedEmail(id, dto, req.user.id);
  }

  @Get('/email-notifications/claim-template')
  @ApiOperation({
    summary: '[Admin] 获取认领通知邮件模板',
    description: '管理后台获取认领通知邮件模板配置',
  })
  getClaimNotificationTemplate() {
    return this.adminService.getClaimNotificationTemplate();
  }

  @Put('/email-notifications/claim-template')
  @ApiOperation({
    summary: '[Admin] 更新认领通知邮件模板',
    description: '管理后台更新认领通知邮件模板配置',
  })
  updateClaimNotificationTemplate(
    @Body() dto: UpdateClaimNotificationTemplateDto,
    @Request() req,
  ) {
    return this.adminService.updateClaimNotificationTemplate(dto, req.user.id);
  }

  // ==================== 邮件模板管理 ====================

  @Get('/email-templates')
  @ApiOperation({
    summary: '[Admin] 获取邮件模板列表',
    description: '管理后台获取邮件模板列表，支持分页和筛选',
  })
  getEmailTemplateList(@Query() query: QueryEmailTemplateDto) {
    return this.adminService.getEmailTemplateList(query);
  }

  @Get('/email-templates/:id')
  @ApiOperation({
    summary: '[Admin] 获取邮件模板详情',
    description: '管理后台获取邮件模板详细信息',
  })
  @ApiParam({ name: 'id', description: '模板ID' })
  getEmailTemplate(@Param('id') id: string) {
    return this.adminService.getEmailTemplate(id);
  }

  @Post('/email-templates')
  @ApiOperation({
    summary: '[Admin] 创建邮件模板',
    description: '管理后台创建新的邮件模板',
  })
  createEmailTemplate(@Body() dto: CreateEmailTemplateDto, @Request() req) {
    return this.adminService.createEmailTemplate(dto, req.user.id);
  }

  @Put('/email-templates/:id')
  @ApiOperation({
    summary: '[Admin] 更新邮件模板',
    description: '管理后台更新邮件模板信息',
  })
  @ApiParam({ name: 'id', description: '模板ID' })
  updateEmailTemplate(
    @Param('id') id: string,
    @Body() dto: UpdateEmailTemplateDto,
    @Request() req,
  ) {
    return this.adminService.updateEmailTemplate(id, dto, req.user.id);
  }

  @Delete('/email-templates/:id')
  @ApiOperation({
    summary: '[Admin] 删除邮件模板',
    description: '管理后台删除邮件模板（不能删除默认模板）',
  })
  @ApiParam({ name: 'id', description: '模板ID' })
  deleteEmailTemplate(@Param('id') id: string, @Request() req) {
    return this.adminService.deleteEmailTemplate(id, req.user.id);
  }

  @Post('/email-templates/:id/set-default')
  @ApiOperation({
    summary: '[Admin] 设置默认模板',
    description: '管理后台设置指定模板为默认模板',
  })
  @ApiParam({ name: 'id', description: '模板ID' })
  setDefaultEmailTemplate(@Param('id') id: string, @Request() req) {
    return this.adminService.setDefaultEmailTemplate(id, req.user.id);
  }

  // ==================== 系统管理 ====================

  @Get('/system/user/list')
  @ApiOperation({
    summary: '[Admin] 获取管理员列表',
    description: '管理后台获取管理员账号列表',
  })
  getAdminUserList(@Query() query: QueryAdminUserDto) {
    return this.adminService.getAdminUserList(query);
  }

  @Post('/create/user/system')
  @ApiOperation({
    summary: '[Admin] 创建管理员',
    description: '管理后台创建新管理员账号，需要超级管理员权限',
  })
  createAdminUser(@Body() dto: CreateAdminUserDto, @Request() req) {
    return this.adminService.createAdminUser(dto, req.user.id);
  }

  @Put('/update/user/system/:id')
  @ApiOperation({
    summary: '[Admin] 更新管理员',
    description: '管理后台更新管理员信息',
  })
  @ApiParam({ name: 'id', description: '管理员ID' })
  updateAdminUser(
    @Param('id') id: string,
    @Body() dto: UpdateAdminUserDto,
    @Request() req,
  ) {
    return this.adminService.updateAdminUser(id, dto, req.user.id);
  }

  @Delete('/delete/user/system/:id')
  @ApiOperation({
    summary: '[Admin] 删除管理员',
    description: '管理后台删除管理员账号，需要超级管理员权限',
  })
  @ApiParam({ name: 'id', description: '管理员ID' })
  deleteAdminUser(@Param('id') id: string, @Request() req) {
    return this.adminService.deleteAdminUser(id, req.user.id);
  }

  @Get('/system/logs/list')
  @ApiOperation({
    summary: '[Admin] 获取操作日志',
    description: '管理后台获取管理员操作日志列表',
  })
  getOperationLogList(@Query() query: QueryOperationLogDto) {
    return this.adminService.getOperationLogList(query);
  }

  @Get('/system/logs/api-operation')
  @ApiOperation({
    summary: '[Admin] 获取 API 操作日志',
    description: '管理后台获取 API 请求操作日志列表',
  })
  getApiOperationLogList(@Query() query: QueryApiOperationLogDto) {
    return this.adminService.getApiOperationLogList(query);
  }

  @Get('/system/logs/security')
  @ApiOperation({
    summary: '[Admin] 获取安全日志',
    description: '管理后台获取安全事件日志列表',
  })
  getSecurityLogList(@Query() query: QuerySecurityLogDto) {
    return this.adminService.getSecurityLogList(query);
  }

  @Get('/system/logs/api-operation/:id')
  @ApiOperation({
    summary: '[Admin] 获取 API 操作日志详情',
    description: '管理后台获取单条 API 操作日志的详细信息',
  })
  @ApiParam({ name: 'id', description: '日志ID' })
  getApiOperationLogDetail(@Param('id') id: string) {
    return this.adminService.getApiOperationLogDetail(id);
  }

  @Get('/system/logs/security/:id')
  @ApiOperation({
    summary: '[Admin] 获取安全日志详情',
    description: '管理后台获取单条安全日志的详细信息',
  })
  @ApiParam({ name: 'id', description: '日志ID' })
  getSecurityLogDetail(@Param('id') id: string) {
    return this.adminService.getSecurityLogDetail(id);
  }

  @Post('/system/security/test')
  @ApiOperation({
    summary: '[Admin] 测试安全日志',
    description: '用于测试安全日志记录功能，可以触发各种类型的安全事件',
  })
  async testSecurityLog(
    @Body() body: { eventType: string; severity?: string; description?: string },
    @Request() req,
  ) {
    const ip = req.ip || (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || 'Unknown';
    const userAgent = req.headers['user-agent'];
    const userId = req.user?.id;

    const eventTypeMap: Record<string, SecurityEventType> = {
      SQL_INJECTION: SecurityEventType.SQL_INJECTION,
      XSS_ATTEMPT: SecurityEventType.XSS_ATTEMPT,
      RATE_LIMIT: SecurityEventType.RATE_LIMIT,
      AUTH_FAILURE: SecurityEventType.AUTH_FAILURE,
      BRUTE_FORCE: SecurityEventType.BRUTE_FORCE,
      UNAUTHORIZED_ACCESS: SecurityEventType.UNAUTHORIZED_ACCESS,
      SUSPICIOUS_ACTIVITY: SecurityEventType.SUSPICIOUS_ACTIVITY,
    };

    const severityMap: Record<string, SecuritySeverity> = {
      LOW: SecuritySeverity.LOW,
      MEDIUM: SecuritySeverity.MEDIUM,
      HIGH: SecuritySeverity.HIGH,
      CRITICAL: SecuritySeverity.CRITICAL,
    };

    const eventType = eventTypeMap[body.eventType] || SecurityEventType.SUSPICIOUS_ACTIVITY;
    const severity = body.severity
      ? severityMap[body.severity] || SecuritySeverity.MEDIUM
      : SecuritySeverity.MEDIUM;
    const description =
      body.description || `测试安全事件: ${body.eventType}`;

    await this.securityService.logSecurityEvent({
      eventType,
      severity,
      ip,
      userAgent,
      userId,
      path: req.path,
      payload: JSON.stringify(body),
      description,
    });

    return {
      message: '安全日志已记录',
      event: {
        eventType,
        severity,
        ip,
        description,
      },
    };
  }

  // ==================== 角色权限（系统管理） ====================

  @Get('/system/roles/list')
  @ApiOperation({
    summary: '[Admin] 获取角色列表',
    description: '管理后台获取系统角色列表（分页/筛选）',
  })
  getRoleList(@Query() query: QueryRoleDto) {
    return this.roleService.findAll(query);
  }

  @Post('/system/roles')
  @ApiOperation({
    summary: '[Admin] 创建角色',
    description: '管理后台创建系统角色',
  })
  createRole(@Body() dto: CreateRoleDto) {
    return this.roleService.create(dto);
  }

  @Get('/system/roles/:id')
  @ApiOperation({
    summary: '[Admin] 获取角色详情',
    description: '管理后台获取角色详情（含关联信息）',
  })
  @ApiParam({ name: 'id', description: '角色ID' })
  getRoleDetail(@Param('id') id: string) {
    return this.roleService.findOne(id);
  }

  @Put('/system/roles/:id')
  @ApiOperation({
    summary: '[Admin] 更新角色',
    description: '管理后台更新系统角色信息',
  })
  @ApiParam({ name: 'id', description: '角色ID' })
  updateRole(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.roleService.update(id, dto);
  }

  @Delete('/system/roles/:id')
  @ApiOperation({
    summary: '[Admin] 删除角色',
    description: '管理后台删除系统角色（被管理员占用时不可删除）',
  })
  @ApiParam({ name: 'id', description: '角色ID' })
  deleteRole(@Param('id') id: string) {
    return this.roleService.delete(id);
  }

  @Post('/system/roles/:id/reassign')
  @ApiOperation({
    summary: '[Admin] 迁移角色关联管理员',
    description: '删除角色前，将该角色下的管理员账号迁移到目标角色',
  })
  @ApiParam({ name: 'id', description: '源角色ID' })
  reassignRoleAdmins(
    @Param('id') id: string,
    @Body() dto: ReassignRoleAdminsDto,
  ) {
    return this.roleService.reassignAdmins(id, dto.targetRoleId);
  }

  @Get('/system/roles/:id/menus')
  @ApiOperation({
    summary: '[Admin] 获取角色菜单列表',
    description: '管理后台查看某个角色已分配的菜单（平铺列表）',
  })
  @ApiParam({ name: 'id', description: '角色ID' })
  getRoleMenus(@Param('id') id: string) {
    return this.roleService.getRoleMenus(id);
  }

  @Post('/system/roles/:id/menus')
  @ApiOperation({
    summary: '[Admin] 为角色分配菜单',
    description: '管理后台为角色勾选/保存可见菜单（会覆盖原分配）',
  })
  @ApiParam({ name: 'id', description: '角色ID' })
  assignRoleMenus(@Param('id') id: string, @Body() dto: AssignMenusDto) {
    return this.roleService.assignMenus(id, dto);
  }

  @Post('/system/roles/:id/permissions')
  @ApiOperation({
    summary: '[Admin] 为角色分配权限',
    description: '管理后台为角色分配权限（会覆盖原分配）',
  })
  @ApiParam({ name: 'id', description: '角色ID' })
  assignRolePermissions(
    @Param('id') id: string,
    @Body() dto: AssignPermissionsDto,
  ) {
    return this.roleService.assignPermissions(id, dto);
  }

  @Get('/system/roles/:id/menus/tree')
  @ApiOperation({
    summary: '[Admin] 获取角色菜单树（含权限）',
    description: '管理后台查看某个角色绑定的菜单树，并携带该角色拥有的菜单权限',
  })
  @ApiParam({ name: 'id', description: '角色ID' })
  getRoleMenuTree(@Param('id') id: string) {
    return this.roleService.getRoleMenuTree(id);
  }

  @Get('/system/roles/:id/permissions')
  @ApiOperation({
    summary: '[Admin] 获取角色权限列表',
    description: '管理后台查看某个角色拥有的权限列表',
  })
  @ApiParam({ name: 'id', description: '角色ID' })
  getRolePermissions(@Param('id') id: string) {
    return this.roleService.getRolePermissions(id);
  }

  @Get('/system/menus/tree')
  @ApiOperation({
    summary: '[Admin] 获取全量菜单树',
    description: '管理后台获取系统全量菜单树（用于角色勾选分配）',
  })
  getSystemMenuTree() {
    return this.menuService.getMenuTree();
  }

  // 兼容前端：直接提供 /api/admin/menus/tree（避免 system 前缀导致旧服务 404 时难排查）
  @Get('/menus/tree')
  @ApiOperation({
    summary: '[Admin] 获取全量菜单树（别名）',
    description: '同 /admin/system/menus/tree，用于角色勾选菜单权限',
  })
  getSystemMenuTreeAlias() {
    return this.menuService.getMenuTree();
  }

  // ==================== 菜单权限管理 ====================

  @Get('/menus/user')
  @ApiOperation({
    summary: '[Admin] 获取当前管理员菜单树',
    description: '获取当前登录管理员的菜单树（含权限）',
  })
  getAdminMenus(@Request() req: any) {
    return this.adminService.getAdminMenus(req.user.id);
  }

  @Get('/permissions/user')
  @ApiOperation({
    summary: '[Admin] 获取当前管理员权限列表',
    description: '获取当前登录管理员的所有权限代码列表',
  })
  getAdminPermissions(@Request() req: any) {
    return this.adminService.getAdminPermissions(req.user.id);
  }

  // ==================== 统计数据 ====================

  @Get('/statistics/dashboard')
  @ApiOperation({
    summary: '[Admin] 获取数据大屏统计',
    description: '管理后台获取运营数据大屏的统计数据',
  })
  getDashboardStats() {
    return this.adminService.getDashboardStats();
  }

  @Get('/statistics/content')
  @ApiOperation({
    summary: '[Admin] 获取内容统计',
    description: '管理后台获取内容相关的统计数据',
  })
  getContentStats() {
    return this.adminService.getContentStats();
  }
}
