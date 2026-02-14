import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SiteService } from './site.service';

@ApiTags('站点内容')
@Controller('/web/meta')
export class SiteMetaPageController {
  constructor(private readonly siteService: SiteService) {}

  @Get()
  @ApiOperation({
    summary: '[Website] 获取SEO Meta配置',
    description: '官网页面SEO Meta标签配置（单例）',
  })
  getMeta() {
    return this.siteService.getMeta();
  }
}
