import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { MenuService } from './menu.service';
import { CreateMenuDto, UpdateMenuDto, QueryMenuDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

/**
 * 菜单管理控制器
 */
@ApiTags('后台路由菜单管理')
@Controller('/menus')
@UseGuards(JwtAuthGuard)
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Post('/update')
  @ApiOperation({
    summary: '[admin] 更新菜单',
    description: 'admin后台更新菜单',
  })
  create(@Body() createMenuDto: CreateMenuDto) {
    return this.menuService.create(createMenuDto);
  }

  @Get('/list')
  @ApiOperation({
    summary: '[admin] 获取菜单列表',
    description: 'admin后台获取菜单',
  })
  findAll(@Query() query: QueryMenuDto) {
    return this.menuService.findAll(query);
  }

  @Get('/tree')
  @ApiOperation({
    summary: '[admin] 获取菜单树状结构',
  })
  getMenuTree() {
    return this.menuService.getMenuTree();
  }

  @Get('/detail/:id')
  @ApiOperation({
    summary: '[admin] 根据id获取菜单详情',
  })
  findOne(@Param('id') id: string) {
    return this.menuService.findOne(id);
  }

  @Put('/update/:id')
  @ApiOperation({
    summary: '[admin] 根据id更新菜单详情',
  })
  update(@Param('id') id: string, @Body() updateMenuDto: UpdateMenuDto) {
    return this.menuService.update(id, updateMenuDto);
  }

  @Delete('/delete/:id')
  @ApiOperation({
    summary: '[admin] 根据id删除菜单',
  })
  delete(@Param('id') id: string) {
    return this.menuService.delete(id);
  }
}
