import { IsString, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum FavoriteTargetType {
  INSTITUTION = 'INSTITUTION',
  POST = 'POST',
  QUESTION = 'QUESTION',
  NEWS = 'NEWS',
  PROJECT = 'PROJECT',
}

export class CreateFavoriteDto {
  @ApiProperty({ description: '收藏目标ID' })
  @IsString()
  targetId: string;

  @ApiProperty({ description: '收藏目标类型', enum: FavoriteTargetType })
  @IsEnum(FavoriteTargetType)
  targetType: FavoriteTargetType;
}
