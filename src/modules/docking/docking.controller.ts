import {
  Controller,
  Get,
  Post,
  Query,
  Body,
  BadRequestException,
  NotFoundException,
  Res,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { Response } from 'express';
import { DockingService } from './docking.service';

@ApiTags('对接服务')
@Controller('/web/docking')
export class DockingController {
  constructor(private readonly dockingService: DockingService) {}

  @Get('/claim')
  @ApiOperation({
    summary: '[Website] 认领对接项目',
    description: '通过GET请求直接认领对接项目，返回认领结果页面',
  })
  @ApiQuery({ name: 'recordId', description: '对接记录ID', required: true })
  async claimDockingProjectGet(@Query('recordId') recordId: string, @Res() res: Response) {
    if (!recordId) {
      const html = this.generateResultPage(false, '对接记录ID不能为空');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(html);
    }

    try {
      // 先检查是否已认领
      const status = await this.dockingService.getClaimStatus(recordId);
      if (status.isClaimed) {
        const html = this.generateResultPage(true, '项目已认领', status.projectTitle);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(html);
      }

      // 执行认领操作
      const result = await this.dockingService.claimDockingProject(recordId);
      const html = this.generateResultPage(
        true,
        '认领成功！已向企业端发送含资质的对接邮件。',
        result.projectTitle,
      );
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(html);
    } catch (error) {
      const message = error instanceof Error ? error.message : '认领失败，请稍后重试';
      const html = this.generateResultPage(false, message);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(html);
    }
  }

  @Post('/claim')
  @ApiOperation({
    summary: '[Website] 认领对接项目',
    description: '医疗机构通过按钮认领对接项目，系统创建项目认领申请记录',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        recordId: { type: 'string', description: '对接记录ID' },
        token: { type: 'string', description: '认领 token' },
      },
      required: ['recordId'],
    },
  })
  async claimDockingProject(
    @Body() body: { recordId: string; token?: string },
  ) {
    const { recordId, token } = body;
    if (!recordId) {
      throw new BadRequestException('对接记录ID不能为空');
    }

    try {
      const result = await this.dockingService.claimDockingProject(recordId, token);
      return {
        success: true,
        message: '认领成功，已创建项目认领申请',
        ...result,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(
        error instanceof Error ? error.message : '认领失败，请稍后重试',
      );
    }
  }

  @Get('/claim/verify')
  @ApiOperation({
    summary: '[Website] 验证认领 token',
    description: '验证认领链接的 token 是否有效',
  })
  @ApiQuery({ name: 'recordId', description: '对接记录ID', required: true })
  @ApiQuery({ name: 'token', description: '认领 token', required: true })
  async verifyClaimToken(@Query('recordId') recordId: string, @Query('token') token: string) {
    if (!recordId || !token) {
      throw new BadRequestException('对接记录ID和 token 不能为空');
    }

    try {
      const response = await this.dockingService.verifyClaimToken(recordId, token);
      console.log('***************验证认领链接的 token 是否有效*****************', response);
      return response;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(
        error instanceof Error ? error.message : '验证失败',
      );
    }
  }

  @Get('/claim/status')
  @ApiOperation({
    summary: '[Website] 查询认领状态',
    description: '查询对接记录的认领状态',
  })
  @ApiQuery({ name: 'recordId', description: '对接记录ID', required: true })
  async getClaimStatus(@Query('recordId') recordId: string) {
    if (!recordId) {
      throw new BadRequestException('对接记录ID不能为空');
    }
    return this.dockingService.getClaimStatus(recordId);
  }

  /**
   * 生成认领结果页面HTML
   */
  private generateResultPage(success: boolean, message: string, projectTitle?: string) {
    return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${success ? '认领成功' : '认领失败'}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Microsoft YaHei", sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .container {
      background: white;
      border-radius: 12px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      max-width: 500px;
      width: 100%;
      padding: 40px;
      text-align: center;
    }
    .icon {
      width: 80px;
      height: 80px;
      margin: 0 auto 20px;
      background: ${success ? '#52c41a' : '#ff4d4f'};
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 40px;
      color: white;
    }
    h1 {
      font-size: 24px;
      color: #333;
      margin-bottom: 10px;
    }
    .project-title {
      font-size: 16px;
      color: #666;
      margin-bottom: 20px;
      word-break: break-word;
    }
    .message {
      font-size: 16px;
      color: ${success ? '#52c41a' : '#ff4d4f'};
      line-height: 1.6;
      margin-bottom: 30px;
    }
    .tip {
      font-size: 14px;
      color: #999;
      margin-top: 20px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">${success ? '✓' : '✗'}</div>
    <h1>${success ? '认领成功' : '认领失败'}</h1>
    ${projectTitle ? `<div class="project-title">${projectTitle}</div>` : ''}
    <div class="message">${message}</div>
    ${success ? '<div class="tip">您可以关闭此页面</div>' : '<div class="tip">如有问题，请联系平台客服</div>'}
  </div>
</body>
</html>
    `.trim();
  }
}

