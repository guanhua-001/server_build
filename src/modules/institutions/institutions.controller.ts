import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Query,
  Put,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { InstitutionsService } from './institutions.service';
import { CreateInstitutionDto, QueryInstitutionDto } from './dto';

/**
 * 机构管理控制器
 *
 * 接口用途说明:
 * - [Website] GET /institutions - 获取机构列表（带筛选）
 * - [Website] GET /institutions/regions - 获取省份地区列表
 * - [Website] GET /institutions/:id - 获取机构详情
 * - [Admin] POST /institutions - 创建机构
 * - [Admin] PATCH /institutions/:id - 更新机构信息
 * - [Admin] DELETE /institutions/:id - 删除机构
 * - [Admin] POST /institutions/:id/contacts - 添加机构联系人
 * - [Admin] POST /institutions/:id/departments - 添加科室专业组
 */
@ApiTags('机构管理')
@Controller('/institutions')
export class InstitutionsController {
  constructor(private readonly institutionsService: InstitutionsService) {}

  // ==================== Admin 管理接口 ====================

  @Post('/web/create')
  @ApiOperation({
    summary: '[website] 创建机构',
    description: '页面用户注册创建新机构',
  })
  create(@Body() createInstitutionDto: CreateInstitutionDto) {
    return this.institutionsService.create(createInstitutionDto);
  }

  @Put('/web/update/:id')
  @ApiOperation({
    summary: '[website] 更新机构信息',
    description: '页面用户更新机构信息',
  })
  @ApiParam({ name: 'id', description: '机构ID' })
  update(
    @Param('id') id: string,
    @Body() updateInstitutionDto: Partial<CreateInstitutionDto>,
  ) {
    return this.institutionsService.update(id, updateInstitutionDto);
  }

  @Delete('/admin/delete/:id')
  @ApiOperation({
    summary: '[Admin] 删除机构',
    description: '管理后台删除机构，需要管理员权限',
  })
  @ApiParam({ name: 'id', description: '机构ID' })
  remove(@Param('id') id: string) {
    return this.institutionsService.remove(id);
  }

  @Post('/web/:id/contacts')
  @ApiOperation({
    summary: '[website] 添加机构联系人',
    description: '页面用户为机构添加联系人，需要管理员权限',
  })
  @ApiParam({ name: 'id', description: '机构ID' })
  addContact(
    @Param('id') id: string,
    @Body()
    contactData: {
      role: string;
      name: string;
      phone?: string;
      email?: string;
    },
  ) {
    return this.institutionsService.addContact(id, contactData);
  }

  @Post('/web/:id/departments')
  @ApiOperation({
    summary: '[website] 添加科室专业组',
    description: '页面用户机构添加科室专业组，需要管理员权限',
  })
  @ApiParam({ name: 'id', description: '机构ID' })
  addDepartment(
    @Param('id') id: string,
    @Body()
    departmentData: {
      name: string;
      leader?: string;
      projectCount?: number;
    },
  ) {
    return this.institutionsService.addDepartment(id, departmentData);
  }

  // ==================== Website 前台接口 ====================

  @Get('/admin/list')
  @ApiOperation({
    summary: '[Website] 获取机构列表',
    description: '前台网站获取机构列表，支持多条件筛选和分页',
  })
  findAll(@Query() query: QueryInstitutionDto) {
    return this.institutionsService.findAll(query);
  }

  @Get('/regions')
  @ApiOperation({
    summary: '[Website] 获取省份地区列表',
    description: '前台网站获取省份地区列表，用于筛选条件',
  })
  getRegions() {
    return this.institutionsService.getRegions();
  }

  @Get('/detail/:id')
  @ApiOperation({
    summary: '[Website] 获取机构详情',
    description: '前台网站获取机构详细信息',
  })
  @ApiParam({ name: 'id', description: '机构ID' })
  findOne(@Param('id') id: string) {
    return this.institutionsService.findOne(id);
  }
}
