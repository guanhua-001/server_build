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
import { SmoInfoService } from './smo-info.service';
import { CreateSmoInfoDto, UpdateSmoInfoDto } from './dto';

@ApiTags('SMO机构信息')
@Controller('smo-info')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SmoInfoController {
  constructor(private readonly smoInfoService: SmoInfoService) {}

  @Post()
  @ApiOperation({ summary: '创建/更新SMO机构信息' })
  create(@Req() req, @Body() createDto: CreateSmoInfoDto) {
    return this.smoInfoService.create(req.user.id, createDto);
  }

  @Get()
  @ApiOperation({ summary: '获取当前用户的SMO机构信息' })
  findMine(@Req() req) {
    return this.smoInfoService.findByUserId(req.user.id);
  }

  @Put()
  @ApiOperation({ summary: '更新SMO机构信息' })
  update(@Req() req, @Body() updateDto: UpdateSmoInfoDto) {
    return this.smoInfoService.update(req.user.id, updateDto);
  }

  @Delete()
  @ApiOperation({ summary: '删除SMO机构信息' })
  delete(@Req() req) {
    return this.smoInfoService.delete(req.user.id);
  }
}

