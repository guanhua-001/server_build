import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CroInfoService } from './cro-info.service';
import { CreateCroInfoDto, UpdateCroInfoDto } from './dto';

@ApiTags('CRO机构信息')
@Controller('web/cro-info')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CroInfoController {
  constructor(private readonly croInfoService: CroInfoService) {}

  @Post('create')
  @ApiOperation({ summary: '创建/更新CRO机构信息' })
  create(@Req() req, @Body() createDto: CreateCroInfoDto) {
    return this.croInfoService.create(req.user.id, createDto);
  }

  @Get()
  @ApiOperation({ summary: '获取当前用户的CRO机构信息' })
  findMine(@Req() req) {
    return this.croInfoService.findByUserId(req.user.id);
  }

  @Put('update')
  @ApiOperation({ summary: '更新CRO机构信息' })
  update(@Req() req, @Body() updateDto: UpdateCroInfoDto) {
    return this.croInfoService.update(req.user.id, updateDto);
  }

  @Delete('delete')
  @ApiOperation({ summary: '删除CRO机构信息' })
  delete(@Req() req) {
    return this.croInfoService.delete(req.user.id);
  }
}
