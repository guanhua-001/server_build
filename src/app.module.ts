import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './modules/prisma';
import { CommonModule } from './common/common.module';
import { UsersModule } from './modules/users/users.module';
import { InstitutionsModule } from './modules/institutions/institutions.module';
import { PostsModule } from './modules/posts/posts.module';
import { NewsModule } from './modules/news/news.module';
import { AnnouncementsModule } from './modules/announcements/announcements.module';
import { ServicesModule } from './modules/services/services.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { AuthModule } from './modules/auth/auth.module';
import { FavoritesModule } from './modules/favorites/favorites.module';
import { QuestionsModule } from './modules/questions/questions.module';
import { MessagesModule } from './modules/messages/messages.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { FollowsModule } from './modules/follows/follows.module';
import { AdminModule } from './modules/admin/admin.module';
import { MenuModule } from '@/modules/menu';
import { PermissionModule } from '@/modules/permission';
import { RoleModule } from '@/modules/role';
import { SiteModule } from './modules/site/site.module';
import { TasksModule } from '@/modules/tasks';
import { CompanyInfoModule } from './modules/company-info/company-info.module';
import { CroInfoModule } from './modules/cro-info/cro-info.module';
import { SmoInfoModule } from './modules/smo-info/smo-info.module';
import { UploadModule } from '@/modules/upload';
import { EmailModule } from './modules/email/email.module';
import { DockingModule } from './modules/docking/docking.module';
import { SearchModule } from './modules/search/search.module';
import { LoggingMiddleware, RateLimitGuard } from '@/common';
import { OptionalJwtAuthGuard } from './modules/auth/optional-jwt-auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    CommonModule,
    UsersModule,
    InstitutionsModule,
    PostsModule,
    NewsModule,
    AnnouncementsModule,
    ServicesModule,
    ProjectsModule,
    AuthModule,
    FavoritesModule,
    QuestionsModule,
    MessagesModule,
    NotificationsModule,
    FollowsModule,
    AdminModule,
    MenuModule,
    PermissionModule,
    RoleModule,
    SiteModule,
    UploadModule,
    TasksModule,
    CompanyInfoModule,
    CroInfoModule,
    SmoInfoModule,
    UploadModule,
    EmailModule,
    DockingModule,
    SearchModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // 全局可选认证守卫 - 验证所有携带 token 的请求
    // 确保被删除/封禁的用户 token 立即失效
    {
      provide: APP_GUARD,
      useClass: OptionalJwtAuthGuard,
    },
    // 全局速率限制守卫
    {
      provide: APP_GUARD,
      useClass: RateLimitGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // 应用日志中间件到所有路由
    consumer.apply(LoggingMiddleware).forRoutes('*');
  }
}
