// 强制使用 Prisma 二进制引擎，避免 Data Proxy 依赖
process.env.PRISMA_CLIENT_ENGINE_TYPE = 'binary';

import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import * as bodyParser from 'body-parser';
import { AppModule } from './app.module';
import {
  GlobalExceptionFilter,
  LoggingInterceptor,
  TransformInterceptor,
  SanitizePipe,
} from '@/common';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // 信任代理（重要：用于获取真实客户端IP）
  // 如果应用部署在反向代理（如 Nginx）后面，需要设置此选项
  app.set('trust proxy', true);

  // 增加请求体大小限制（支持富文本中的 base64 图片）
  app.use(bodyParser.json({ limit: '50mb' }));
  app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

  //全局api前缀
  app.setGlobalPrefix('api/v2');

  // 配置静态文件服务（上传文件访问）
  app.useStaticAssets(join(process.cwd(), 'uploads'), {
    prefix: '/api/uploads/',
  });

  // 全局异常过滤器
  app.useGlobalFilters(new GlobalExceptionFilter());

  // 全局拦截器
  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new TransformInterceptor(),
  );

  // 全局验证管道（带数据清洗）
  app.useGlobalPipes(
    // 数据清洗管道（防 SQL 注入和 XSS）
    new SanitizePipe(),
    // 验证管道
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // 启用 CORS
  app.enableCors({
    origin: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // Website API: /api/page/xxx
  // Admin API: /api/server/xxx

  // Swagger 文档配置
  const config = new DocumentBuilder()
    .setTitle('MIPL 临床试验平台 API')
    .setDescription('临床试验全链条服务平台后端 API 文档')
    .setVersion('1.0')
    .addTag('认证授权', '用户登录、注册、密码修改等')
    .addTag('用户管理', '用户信息管理、签到等')
    .addTag('机构管理', '临床试验机构查询、管理')
    .addTag('社区帖子', '社区帖子发布、评论')
    .addTag('问答', '问答社区')
    .addTag('文章', '文章发布与管理')
    .addTag('行业资讯资讯', '行业行业资讯资讯')
    .addTag('公告管理', '系统公告')
    .addTag('商城服务', '服务商城')
    .addTag('收藏', '收藏管理')
    .addTag('消息', '私信消息')
    .addTag('通知', '系统通知')
    .addTag('关注', '用户关注')
    .addTag('管理后台', '后台管理接口')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  const port = process.env.PORT || 3002;
  await app.listen(port);

  logger.log(`🚀 Application is running on: http://localhost:${port}`);
  logger.log(`📚 Swagger documentation: http://localhost:${port}/docs`);
  logger.log(`📌 API Routes:`);
  logger.log(`   - Website API: http://localhost:${port}/api/web/*`);
  logger.log(`   - Admin API: http://localhost:${port}/api/admin/*`);
  logger.log(
    `🛡️ Security features enabled: SQL Injection Prevention, XSS Protection, Rate Limiting`,
  );
}
bootstrap();
