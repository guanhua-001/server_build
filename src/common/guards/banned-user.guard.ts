import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

/**
 * 禁用用户守卫
 * 
 * 对于 BANNED 状态的用户：
 * - 允许更新个人资料
 * - 允许绑定/更新机构信息（companyInfo、croInfo、smoInfo、institution）
 * - 允许上传图片和文件（用于完善个人资料和机构信息）
 * - 允许点赞帖子（但不允许点赞评论）
 * - 禁止创建内容（post、news、QA、评论、回答等）
 * 
 * 使用方式：
 * @UseGuards(JwtAuthGuard, BannedUserGuard)
 */
@Injectable()
export class BannedUserGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const method = request.method;
    const user = request.user;
    const url = request.url || request.path || '';

    // 如果没有用户信息（未登录），不进行限制
    // 这种情况应该由 JwtAuthGuard 处理
    if (!user) {
      return true;
    }

    // 只对写操作进行检查
    const writeMethods = ['POST', 'PUT', 'DELETE', 'PATCH'];
    if (!writeMethods.includes(method)) {
      return true;
    }

    // 检查用户状态
    if (user.status === 'BANNED') {
      // 允许 BANNED 用户访问的路由白名单（个人资料和机构信息更新）
      const allowedRoutes = [
        '/web/user/update/',                    // 更新用户信息
        '/company-info',                        // 企业信息（POST/PUT）
        '/web/cro-info/create',                 // 创建CRO机构信息
        '/web/cro-info/update',                 // 更新CRO机构信息
        '/smo-info',                            // SMO机构信息（POST/PUT）
        '/web/institutions/me',                 // 更新机构资料（PUT）
        '/web/institutions/me/departments',      // 科室管理（POST/PUT/DELETE）
        '/upload/image',                        // 上传图片（支持 /admin/upload/image 和 /web/upload/image）
        '/upload/single',                       // 上传单个文件（用于上传证书等）
        '/upload/multiple',                     // 上传多个文件（用于批量上传）
      ];

      // 检查是否是帖子点赞操作（允许 BANNED 用户点赞帖子，但不允许点赞评论）
      const isPostLike = (url.includes('/posts/web/') || url.includes('/web/posts/')) && 
                         url.includes('/like') && 
                         !url.includes('/comments');
      
      if (isPostLike) {
        return true;
      }

      // 检查当前路由是否在白名单中
      const isAllowedRoute = allowedRoutes.some(route => url.includes(route));

      if (isAllowedRoute) {
        // 允许访问个人资料和机构信息更新
        return true;
      }

      // 禁止创建内容的路由（明确禁止的操作）
      const forbiddenContentRoutes = [
        '/web/posts/create',                    // 创建帖子
        '/web/news/create',                     // 创建行业资讯
        '/web/questions/create',                // 创建问题
        '/web/posts/',                          // 帖子相关写操作（评论、更新等，但不包括点赞）
        '/web/questions/',                      // 问题相关写操作（回答、采纳等）
        '/admin/create',                        // 管理后台创建内容
      ];

      // 检查是否是禁止创建内容的路由
      const isForbiddenContentRoute = forbiddenContentRoutes.some(route => {
        if (route === '/web/posts/') {
          // 对于帖子路由，检查是否是写操作（评论、更新等），但排除点赞
          // 注意：由于已经过滤了 GET 方法，这里只需要检查路径模式
          return url.includes(route) && (
            url.includes('/comments') ||
            url.includes('/update') ||
            url.includes('/delete')
            // 注意：不包含 /like，因为点赞已经在上面被允许了
          );
        }
        if (route === '/web/questions/') {
          // 对于问题路由，检查是否是写操作（回答、采纳等）
          return url.includes(route) && (
            url.includes('/answers') ||
            url.includes('/like') ||
            url.includes('/update') ||
            url.includes('/delete') ||
            url.includes('/accept')
          );
        }
        return url.includes(route);
      });

      if (isForbiddenContentRoute) {
        throw new ForbiddenException(
          '你的个人资料正在审核，无法执行此操作。如有疑问，请联系管理员。',
        );
      }

      // 对于其他未明确允许的路由，默认禁止 BANNED 用户执行写操作
      throw new ForbiddenException(
        '你的个人资料正在审核，无法执行此操作。如有疑问，请联系管理员。',
      );
    }

    return true;
  }
}

