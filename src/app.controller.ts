import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AppService } from './app.service';

/**
 * 应用根控制器
 *
 * 接口用途说明:
 * - [Public] GET / - 健康检查接口，用于检测服务是否正常运行
 */
@ApiTags('系统')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({
    summary: '[Public] 健康检查',
    description: '检测服务是否正常运行，返回服务状态',
  })
  getHello(): string {
    return this.appService.getHello();
  }
}
