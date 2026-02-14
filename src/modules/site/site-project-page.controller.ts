import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SiteService } from './site.service';

@ApiTags('站点内容')
@Controller('/web/project')
export class SiteProjectPageController {
  constructor(private readonly siteService: SiteService) {}

  @Get('/config')
  @ApiOperation({
    summary: '[Website] 获取项目页面配置',
    description: '项目列表页面 Hero 区域所需的所有配置内容（单例）',
  })
  getProjectConfig() {
    return this.siteService.getProject();
  }
}

