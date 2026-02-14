import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SiteService } from './site.service';
import {
  QueryContactMessageDto,
  UpdateContactMessageDto,
  UpdateSiteAboutDto,
  UpdateSiteContactDto,
  UpdateSiteFooterDto,
  UpdateSiteHomeDto,
  UpdateSiteMetaDto,
  UpdateSitePrivacyDto,
  UpdateSiteServiceDto,
  UpdateSiteTermsDto,
  UpdateSiteProjectDto,
} from './dto';

@ApiTags('Admin 站点内容')
@Controller('/admin/site')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SiteAdminController {
  constructor(private readonly siteService: SiteService) {}

  // ==================== About ====================

  @Get('/about')
  @ApiOperation({ summary: '[Admin] 获取关于我们内容' })
  getAbout() {
    return this.siteService.getAbout();
  }

  @Put('/update/about')
  @ApiOperation({ summary: '[Admin] 更新关于我们内容（整体覆盖）' })
  updateAbout(@Body() dto: UpdateSiteAboutDto) {
    return this.siteService.updateAbout(dto);
  }

  // ==================== Contact ====================

  @Get('/contact')
  @ApiOperation({ summary: '[Admin] 获取联系我们内容' })
  getContact() {
    return this.siteService.getContact();
  }

  @Put('/update/contact')
  @ApiOperation({ summary: '[Admin] 更新联系我们内容（整体覆盖）' })
  updateContact(@Body() dto: UpdateSiteContactDto) {
    return this.siteService.updateContact(dto);
  }

  // ==================== Contact Messages ====================

  @Get('/contact/messages/list')
  @ApiOperation({ summary: '[Admin] 获取联系表单留言列表' })
  listMessages(@Query() query: QueryContactMessageDto) {
    return this.siteService.listContactMessages(query);
  }

  @Get('/contact/detail/messages/:id')
  @ApiOperation({ summary: '[Admin] 获取单条留言详情' })
  @ApiParam({ name: 'id', description: '留言ID' })
  getMessage(@Param('id') id: string) {
    return this.siteService.getContactMessage(id);
  }

  @Put('/contact/detail/messages/:id')
  @ApiOperation({ summary: '[Admin] 更新留言状态/备注' })
  @ApiParam({ name: 'id', description: '留言ID' })
  updateMessage(@Param('id') id: string, @Body() dto: UpdateContactMessageDto) {
    return this.siteService.updateContactMessage(id, dto);
  }

  // ==================== Footer ====================

  @Get('/footer')
  @ApiOperation({ summary: '[Admin] 获取页脚配置' })
  getFooter() {
    return this.siteService.getFooter();
  }

  @Put('/update/footer')
  @ApiOperation({ summary: '[Admin] 更新页脚配置（整体覆盖）' })
  updateFooter(@Body() dto: UpdateSiteFooterDto) {
    return this.siteService.updateFooter(dto);
  }

  // ==================== Home ====================

  @Get('/home')
  @ApiOperation({ summary: '[Admin] 获取首页配置' })
  getHome() {
    return this.siteService.getHome();
  }

  @Put('/update/home')
  @ApiOperation({ summary: '[Admin] 更新首页配置（整体覆盖）' })
  updateHome(@Body() dto: UpdateSiteHomeDto) {
    return this.siteService.updateHome(dto);
  }

  // ==================== Meta ====================

  @Get('/meta')
  @ApiOperation({ summary: '[Admin] 获取SEO Meta配置' })
  getMeta() {
    return this.siteService.getMeta();
  }

  @Put('/update/meta')
  @ApiOperation({ summary: '[Admin] 更新SEO Meta配置' })
  updateMeta(@Body() dto: UpdateSiteMetaDto) {
    return this.siteService.updateMeta(dto);
  }

  // ==================== Service ====================

  @Get('/service')
  @ApiOperation({ summary: '[Admin] 获取服务内容' })
  getService() {
    return this.siteService.getService();
  }

  @Put('/update/service')
  @ApiOperation({ summary: '[Admin] 更新服务内容（富文本）' })
  updateService(@Body() dto: UpdateSiteServiceDto) {
    return this.siteService.updateService(dto);
  }

  // ==================== Terms ====================

  @Get('/terms')
  @ApiOperation({ summary: '[Admin] 获取服务条款内容' })
  getTerms() {
    return this.siteService.getTerms();
  }

  @Put('/update/terms')
  @ApiOperation({ summary: '[Admin] 更新服务条款内容（富文本）' })
  updateTerms(@Body() dto: UpdateSiteTermsDto) {
    return this.siteService.updateTerms(dto);
  }

  @Delete('/terms')
  @ApiOperation({ summary: '[Admin] 删除服务条款内容' })
  deleteTerms() {
    return this.siteService.deleteTerms();
  }

  // ==================== Privacy ====================

  @Get('/privacy')
  @ApiOperation({ summary: '[Admin] 获取隐私政策内容' })
  getPrivacy() {
    return this.siteService.getPrivacy();
  }

  @Put('/update/privacy')
  @ApiOperation({ summary: '[Admin] 更新隐私政策内容（富文本）' })
  updatePrivacy(@Body() dto: UpdateSitePrivacyDto) {
    return this.siteService.updatePrivacy(dto);
  }

  @Delete('/privacy')
  @ApiOperation({ summary: '[Admin] 删除隐私政策内容' })
  deletePrivacy() {
    return this.siteService.deletePrivacy();
  }

  // ==================== Project ====================

  @Get('/project')
  @ApiOperation({ summary: '[Admin] 获取项目页面配置' })
  getProject() {
    return this.siteService.getProject();
  }

  @Put('/update/project')
  @ApiOperation({ summary: '[Admin] 更新项目页面配置' })
  updateProject(@Body() dto: UpdateSiteProjectDto) {
    return this.siteService.updateProject(dto);
  }
}
