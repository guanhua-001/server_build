import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SiteService } from './site.service';
import { CreateContactMessageDto } from './dto';

@ApiTags('站点内容')
@Controller('/web/contact')
export class SiteContactPageController {
  constructor(private readonly siteService: SiteService) {}

  @Get()
  @ApiOperation({
    summary: '[Website] 获取联系我们页面内容',
    description: '官网“联系我们”页面所需的联系信息/办公地点/咨询类型等（单例）',
  })
  getContact() {
    return this.siteService.getContact();
  }

  @Post('/create')
  @ApiOperation({
    summary: '[Website] 提交联系表单',
    description: '官网“联系我们”页面的留言提交，后续由后台处理',
  })
  createMessage(@Body() dto: CreateContactMessageDto) {
    return this.siteService.createContactMessage(dto);
  }
}
