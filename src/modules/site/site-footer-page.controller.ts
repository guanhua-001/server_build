import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SiteService } from './site.service';

@ApiTags('站点内容')
@Controller('/web/footer')
export class SiteFooterPageController {
  constructor(private readonly siteService: SiteService) {}

  @Get()
  @ApiOperation({
    summary: '[Website] 获取页脚配置',
    description: '官网页脚所需的所有结构化内容（单例）',
  })
  getFooter() {
    return this.siteService.getFooter();
  }
}
