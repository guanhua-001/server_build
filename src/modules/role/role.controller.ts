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
import { RoleService } from './role.service';
import {
  CreateRoleDto,
  UpdateRoleDto,
  QueryRoleDto,
  AssignMenusDto,
  AssignPermissionsDto,
} from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('后台用户角色管理')
@Controller('/admin/roles')
@UseGuards(JwtAuthGuard)
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Post('/create')
  create(@Body() createRoleDto: CreateRoleDto) {
    return this.roleService.create(createRoleDto);
  }

  @Get('/list')
  findAll(@Query() query: QueryRoleDto) {
    return this.roleService.findAll(query);
  }

  @Get('/detail/:id')
  findOne(@Param('id') id: string) {
    return this.roleService.findOne(id);
  }

  @Put('/update/:id')
  update(@Param('id') id: string, @Body() updateRoleDto: UpdateRoleDto) {
    return this.roleService.update(id, updateRoleDto);
  }

  @Delete('/delete/:id')
  delete(@Param('id') id: string) {
    return this.roleService.delete(id);
  }

  @Post('/update/:id/menus')
  assignMenus(@Param('id') id: string, @Body() assignMenusDto: AssignMenusDto) {
    return this.roleService.assignMenus(id, assignMenusDto);
  }

  @Get('/detail/:id/menus')
  getRoleMenus(@Param('id') id: string) {
    return this.roleService.getRoleMenus(id);
  }

  @Get('/:id/menus/tree')
  getRoleMenuTree(@Param('id') id: string) {
    return this.roleService.getRoleMenuTree(id);
  }

  @Post('/update/:id/permissions')
  assignPermissions(
    @Param('id') id: string,
    @Body() assignPermissionsDto: AssignPermissionsDto,
  ) {
    return this.roleService.assignPermissions(id, assignPermissionsDto);
  }

  @Get('/detail/:id/permissions')
  getRolePermissions(@Param('id') id: string) {
    return this.roleService.getRolePermissions(id);
  }
}
