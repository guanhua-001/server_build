import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PostsService } from '../posts/posts.service';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(private readonly postsService: PostsService) {}

  /**
   * 每小时自动同步热门话题统计
   * 根据帖子标签更新热门话题的讨论数量
   */
  @Cron(CronExpression.EVERY_HOUR)
  async syncHotTopics() {
    this.logger.log('开始同步热门话题统计...');
    try {
      const result = await this.postsService.syncHotTopicsFromPosts();
      this.logger.log(`热门话题同步完成: ${result.message}`);
    } catch (error) {
      this.logger.error('热门话题同步失败', error);
    }
  }

  /**
   * 每天凌晨2点更新热门话题排名
   */
  @Cron('0 2 * * *')
  async updateHotTopicsRanking() {
    this.logger.log('开始更新热门话题排名...');
    try {
      const result = await this.postsService.updateHotTopicsCount();
      this.logger.log(`热门话题排名更新完成: ${result.message}`);
    } catch (error) {
      this.logger.error('热门话题排名更新失败', error);
    }
  }
}
