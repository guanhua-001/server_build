import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SiteService } from './site.service';

@ApiTags('站点内容')
@Controller('/web/about')
export class SiteAboutPageController {
  constructor(private readonly siteService: SiteService) {}

  @Get()
  @ApiOperation({
    summary: '[Website] 获取关于我们页面内容',
    description: '官网“关于我们”页面所需的所有结构化内容（单例）',
  })
  getAbout() {
    return this.siteService.getAbout();
  }
}
