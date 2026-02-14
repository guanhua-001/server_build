import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SiteService } from './site.service';

@ApiTags('站点内容')
@Controller('/web/terms')
export class SiteTermsPageController {
  constructor(private readonly siteService: SiteService) {}

  @Get()
  @ApiOperation({
    summary: '[Website] 获取服务条款内容',
    description: '官网服务条款页面所需的内容（富文本HTML）',
  })
  getTerms() {
    return this.siteService.getTerms();
  }
}
