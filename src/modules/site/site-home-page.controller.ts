import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SiteService } from './site.service';

@ApiTags('站点内容')
@Controller('/web/home')
export class SiteHomePageController {
  constructor(private readonly siteService: SiteService) {}

  @Get()
  @ApiOperation({
    summary: '[Website] 获取首页配置',
    description: '官网首页 Hero 区域所需的所有结构化内容（单例）。全局守卫会自动验证 token（如果存在）',
  })
  getHome() {
    return this.siteService.getHome();
  }
}
