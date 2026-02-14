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
import { ApiTags, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import { ServicesService } from './services.service';
import { CreateServiceDto } from './dto/create-service.dto';

/**
 * 商城服务控制器
 *
 * 接口用途说明:
 * - [Website] GET /page/services - 获取服务列表
 * - [Website] GET /page/services/home - 获取首页服务
 * - [Website] GET /page/services/:id - 获取服务详情
 * - [Website] POST /page/services/submit - 提交项目需求
 * - [Admin] GET /api/admin/services - 获取服务列表（管理后台）
 * - [Admin] POST /api/admin/services - 创建服务
 * - [Admin] PUT /api/admin/services/:id - 更新服务
 * - [Admin] DELETE /api/admin/services/:id - 删除服务
 * - [Admin] POST /api/admin/services/:id/approve - 审核通过（上架）
 * - [Admin] POST /api/admin/services/:id/deactivate - 下架
 */
@ApiTags('商城服务')
@Controller('/page/services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  // ==================== Admin 管理接口 ====================

  @Post()
  @ApiOperation({
    summary: '[Admin] 创建服务',
    description: '管理后台创建服务项目，需要管理员权限',
  })
  create(@Body() createServiceDto: CreateServiceDto) {
    return this.servicesService.create(createServiceDto);
  }

  @Put(':id')
  @ApiOperation({
    summary: '[Admin] 更新服务',
    description: '管理后台更新服务项目，需要管理员权限',
  })
  @ApiParam({ name: 'id', description: '服务ID' })
  update(
    @Param('id') id: string,
    @Body() updateServiceDto: Partial<CreateServiceDto>,
  ) {
    return this.servicesService.update(id, updateServiceDto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: '[Admin] 删除服务',
    description: '管理后台删除服务项目，需要管理员权限',
  })
  @ApiParam({ name: 'id', description: '服务ID' })
  remove(@Param('id') id: string) {
    return this.servicesService.remove(id);
  }

  // ==================== Website 前台接口 ====================

  @Post('submit')
  @ApiOperation({
    summary: '[Website] 提交项目需求',
    description: '用户提交项目需求信息，包含项目基本信息、期望要求、联系方式和附件',
  })
  submitProject(@Body() createServiceDto: CreateServiceDto) {
    // 项目提交时，默认设置为非激活状态，需要管理员审核
    return this.servicesService.create({
      ...createServiceDto,
      isActive: false,
     
      title: createServiceDto.title || '项目需求',
    });
  }

  @Get()
  @ApiOperation({
    summary: '[Website] 获取服务列表',
    description: '前台网站获取服务列表，支持分页',
  })
  @ApiQuery({ name: 'page', required: false, description: '页码' })
  @ApiQuery({ name: 'limit', required: false, description: '每页数量' })
  findAll(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.servicesService.findAll(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
  }

  @Get('home')
  @ApiOperation({
    summary: '[Website] 获取首页服务',
    description: '前台网站首页展示服务项目',
  })
  getHomeServices(@Query('limit') limit?: string) {
    return this.servicesService.getHomeServices(
      limit ? parseInt(limit, 10) : 3,
    );
  }

  @Get(':id')
  @ApiOperation({
    summary: '[Website] 获取服务详情',
    description: '前台网站获取服务详细信息',
  })
  @ApiParam({ name: 'id', description: '服务ID' })
  findOne(@Param('id') id: string) {
    return this.servicesService.findOne(id);
  }
}
