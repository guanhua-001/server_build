import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SiteService } from './site.service';

@ApiTags('站点内容')
@Controller('/web/privacy')
export class SitePrivacyPageController {
  constructor(private readonly siteService: SiteService) {}

  @Get()
  @ApiOperation({
    summary: '[Website] 获取隐私政策内容',
    description: '官网隐私政策页面所需的内容（富文本HTML）',
  })
  getPrivacy() {
    return this.siteService.getPrivacy();
  }
}
