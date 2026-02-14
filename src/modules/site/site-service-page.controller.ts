import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SiteService } from './site.service';

@ApiTags('站点内容')
@Controller('/web/service')
export class SiteServicePageController {
  constructor(private readonly siteService: SiteService) {}

  @Get()
  @ApiOperation({
    summary: '[Website] 获取服务内容',
    description: '官网服务页面所需的内容（富文本HTML）',
  })
  getService() {
    return this.siteService.getService();
  }
}

