import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { InstitutionsService } from './institutions.service';
import { QueryInstitutionDto, UpdateInstitutionProfileDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

/**
 * Website 机构查询接口（统一走 /api/web 前缀）
 */
@ApiTags('机构管理')
@Controller('/web/institutions')
export class WebInstitutionsController {
  constructor(private readonly institutionsService: InstitutionsService) {}

  private sanitizeProfileName<T extends { name?: unknown }>(profile: T) {
    const rawName = String((profile as any)?.name ?? '');
    if (/^医疗机构-[0-9a-f]{8}$/i.test(rawName)) {
      return { ...(profile as any), name: '' };
    }
    return profile;
  }

  @Get('/recommended')
  @ApiOperation({
    summary: '[Website] 获取推荐机构列表',
    description: '前台首页展示推荐机构（recommendHome=true 且 isPublished=true）',
  })
  getRecommended(@Query('limit') limit?: string) {
    return this.institutionsService.getRecommended(
      limit ? parseInt(limit, 10) : 12,
    );
  }

  @Get('/list')
  @ApiOperation({
    summary: '[Website] 获取机构列表',
    description: '前台网站获取机构列表，支持多条件筛选和分页',
  })
  list(@Query() query: QueryInstitutionDto) {
    return this.institutionsService.listMedicalInstitutions(query);
  }

  @Get('/hot-keywords')
  @ApiOperation({
    summary: '[Website] 获取热门搜索关键字',
    description: '返回搜索次数最多的4个关键字',
  })
  getHotKeywords() {
    return this.institutionsService.getHotSearchKeywords();
  }

  @Get('/regions')
  @ApiOperation({
    summary: '[Website] 获取省份地区列表',
    description: '前台网站获取地区字典（支持省/市/区三级）',
  })
  getRegions(@Query('level') level?: string, @Query('parentCode') parentCode?: string) {
    // 默认返回省份列表（用于筛选）；传 level/parentCode 可查询市/区
    const normLevel = (level || '').toUpperCase();
    const parsedLevel =
      normLevel === 'CITY'
        ? ('CITY' as any)
        : normLevel === 'DISTRICT'
          ? ('DISTRICT' as any)
          : ('PROVINCE' as any);

    return this.institutionsService.getRegions({
      level: parsedLevel,
      parentCode: parentCode || undefined,
    });
  }

  @Get('/detail/:id')
  @ApiOperation({
    summary: '[Website] 获取机构详情',
    description: '前台网站获取机构详细信息',
  })
  @ApiParam({ name: 'id', description: '机构ID' })
  detail(@Param('id') id: string) {
    return this.institutionsService.getWebInstitutionDetail(id);
  }

  private parseJsonValue(raw?: string | null): unknown {
    if (!raw) return null;
    const s = String(raw).trim();
    if (!s) return null;
    if (s.startsWith('{') || s.startsWith('[')) {
      try {
        return JSON.parse(s);
      } catch {
        return s;
      }
    }
    return s;
  }

  /**
   * 从 extra JSON 字段中解析 levelText
   */
  private parseExtraLevelText(raw?: string | null): string {
    if (!raw) return '';
    const s = String(raw).trim();
    if (!s) return '';
    try {
      const v = JSON.parse(s) as { levelText?: string };
      if (!v || typeof v !== 'object') return '';
      const levelText = v.levelText;
      return typeof levelText === 'string' ? levelText.trim() : '';
    } catch {
      return '';
    }
  }

  /**
   * 会员中心：获取当前医疗机构的机构资料（用于回显）
   */
  @Get('/me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 获取我的机构资料',
    description: '会员中心（医疗机构）页面查询机构资料并回显',
  })
  async getMyProfile(@Req() req: any) {
    // 检查用户是否已认证
    if (!req.user || !req.user.id) {
      console.error('[getMyProfile] 用户未认证:', { user: req.user, userId: req.user?.id });
      throw new UnauthorizedException('未授权访问，请先登录');
    }

    console.log('[getMyProfile] 开始处理请求:', { userId: req.user.id });

    try {
      const res = await this.institutionsService.getOrCreateInstitutionProfileByUserId(req.user.id);
      console.log('[getMyProfile] 服务返回数据:', { 
        hasData: !!res, 
        id: res?.id, 
        name: res?.name,
        policyFilesType: typeof res?.policyFiles,
        policyFilesLength: Array.isArray(res?.policyFiles) ? res.policyFiles.length : 'N/A'
      });
      
      const sanitized = this.sanitizeProfileName(res);
      if ((sanitized as any).policyFiles) {
        (sanitized as any).policyFiles = this.parseJsonValue((sanitized as any).policyFiles);
      }
      
      // 从 extra.levelText 获取机构等级，
      const levelFromExtra = this.parseExtraLevelText((sanitized as any)?.extra);
      if (levelFromExtra) {
        (sanitized as any).level = levelFromExtra;
        (sanitized as any).levelText = levelFromExtra;
      }
      
      console.log('[getMyProfile] 返回数据:', { 
        id: sanitized?.id, 
        name: sanitized?.name,
        hasPolicyFiles: !!(sanitized as any)?.policyFiles,
        policyFilesType: typeof (sanitized as any)?.policyFiles,
        level: (sanitized as any)?.level
      });
      
      return sanitized;
    } catch (error) {
      console.error('[getMyProfile] 处理失败:', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        userId: req.user?.id
      });
      // 确保异常被正确抛出，让全局异常过滤器处理
      throw error;
    }
  }

  /**
   * 会员中心：保存我的机构资料
   */
  @Put('/me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 保存我的机构资料',
    description: '会员中心（医疗机构）保存机构资料',
  })
  async updateMyProfile(
    @Req() req: any,
    @Body() dto: UpdateInstitutionProfileDto,
  ) {
    // 检查用户是否已认证
    if (!req.user || !req.user.id) {
      throw new UnauthorizedException('未授权访问，请先登录');
    }

    try {
      const res = await this.institutionsService.updateInstitutionProfileByUserId(req.user.id, dto);
      return this.sanitizeProfileName(res);
    } catch (error) {
      // 确保异常被正确抛出，让全局异常过滤器处理
      throw error;
    }
  }

  /**
   * 会员中心：新增科室专业组（归属当前医疗机构）
   */
  @Post('/me/departments')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 新增科室专业组',
    description: '会员中心（医疗机构）新增科室专业组',
  })
  createMyDepartment(
    @Req() req: any,
    @Body()
    dto: {
      name: string;
      leader?: string;
      projectCount?: number;
      floorLocation?: string;
      projectExperience?: string;
      phase23Experience?: string;
      completedProjects?: string;
      introduction?: string;
    },
  ) {
    return this.institutionsService.getOrCreateInstitutionProfileByUserId(req.user.id).then((inst) =>
      this.institutionsService.addDepartment(inst.id, dto),
    );
  }

  /**
   * 会员中心：更新科室专业组
   */
  @Put('/me/departments/:departmentId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 更新科室专业组',
    description: '会员中心（医疗机构）更新科室专业组',
  })
  @ApiParam({ name: 'departmentId', description: '科室ID' })
  updateMyDepartment(
    @Req() req: any,
    @Param('departmentId') departmentId: string,
    @Body()
    dto: {
      name?: string;
      leader?: string;
      projectCount?: number;
      floorLocation?: string;
      projectExperience?: string;
      phase23Experience?: string;
      completedProjects?: string;
      introduction?: string;
    },
  ) {
    return this.institutionsService.getOrCreateInstitutionProfileByUserId(req.user.id).then((inst) =>
      this.institutionsService.updateDepartment(inst.id, departmentId, dto),
    );
  }

  /**
   * 会员中心：删除科室专业组
   */
  @Delete('/me/departments/:departmentId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '[Website] 删除科室专业组',
    description: '会员中心（医疗机构）删除科室专业组',
  })
  @ApiParam({ name: 'departmentId', description: '科室ID' })
  removeMyDepartment(
    @Req() req: any,
    @Param('departmentId') departmentId: string,
  ) {
    return this.institutionsService.getOrCreateInstitutionProfileByUserId(req.user.id).then((inst) =>
      this.institutionsService.removeDepartment(inst.id, departmentId),
    );
  }

}


