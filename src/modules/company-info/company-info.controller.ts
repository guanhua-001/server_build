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
import { CompanyInfoService } from './company-info.service';
import { CreateCompanyInfoDto, UpdateCompanyInfoDto } from './dto';

@ApiTags('企业信息')
@Controller('company-info')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CompanyInfoController {
  constructor(private readonly companyInfoService: CompanyInfoService) {}

  @Post()
  @ApiOperation({ summary: '创建/更新企业信息' })
  create(@Req() req, @Body() createDto: CreateCompanyInfoDto) {
    return this.companyInfoService.create(req.user.id, createDto);
  }

  @Get()
  @ApiOperation({ summary: '获取当前用户的企业信息' })
  findMine(@Req() req) {
    return this.companyInfoService.findByUserId(req.user.id);
  }

  @Put()
  @ApiOperation({ summary: '更新企业信息' })
  update(@Req() req, @Body() updateDto: UpdateCompanyInfoDto) {
    return this.companyInfoService.update(req.user.id, updateDto);
  }

  @Delete()
  @ApiOperation({ summary: '删除企业信息' })
  delete(@Req() req) {
    return this.companyInfoService.delete(req.user.id);
  }
}

