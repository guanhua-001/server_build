import {
  Controller,
  Get,
  Put,
  Param,
  Query,
  UseGuards,
  Body,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { InstitutionsService } from './institutions.service';
import { QueryInstitutionDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

/**
 * 机构管理控制器 (Admin)
 *
 * 所有接口使用 /admin/institutions 前缀
 */
@ApiTags('机构管理 (Admin)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('/admin/institutions')
export class InstitutionsAdminController {
  constructor(private readonly institutionsService: InstitutionsService) {}

  @Get('/list')
  @ApiOperation({
    summary: '[Admin] 获取机构列表',
    description: '管理后台获取机构列表，支持筛选和分页',
  })
  getList(@Query() query: QueryInstitutionDto) {
    return this.institutionsService.getAdminList(query);
  }

  @Put('/:id/published')
  @ApiOperation({
    summary: '[Admin] 更新机构发布状态',
    description: '下架或上架机构，控制机构在website的展示',
  })
  @ApiParam({ name: 'id', description: '机构ID' })
  updatePublished(
    @Param('id') id: string,
    @Body() body: { isPublished: boolean },
  ) {
    return this.institutionsService.updatePublished(id, body.isPublished);
  }

  @Put('/:id/recommend-home')
  @ApiOperation({
    summary: '[Admin] 更新机构推荐首页状态',
    description: '设置或取消机构在首页的推荐展示',
  })
  @ApiParam({ name: 'id', description: '机构ID' })
  updateRecommendHome(
    @Param('id') id: string,
    @Body() body: { recommendHome: boolean },
  ) {
    return this.institutionsService.updateRecommendHome(id, body.recommendHome);
  }
}

