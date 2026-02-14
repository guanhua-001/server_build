import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { TasksService } from './tasks.service';
import { PostsModule } from '../posts/posts.module';

@Module({
  imports: [ScheduleModule.forRoot(), PostsModule],
  providers: [TasksService],
})
export class TasksModule {}
