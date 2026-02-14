import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UploadResponseDto {
  @ApiProperty({ description: '文件访问URL（带签名的临时URL或永久URL）' })
  url: string;

  @ApiProperty({ description: 'COS中的文件Key' })
  key: string;

  @ApiProperty({ description: '文件大小（字节）' })
  size: number;

  @ApiProperty({ description: '原始文件名（保留中文等原始名称）' })
  originalName: string;

  @ApiPropertyOptional({ description: 'URL过期时间（秒）' })
  expires?: number;

  @ApiPropertyOptional({
    description: 'URL过期时间（ISO 8601格式）',
    example: '2026-01-29T12:00:00.000Z',
  })
  expiresTime?: string;
}

export class UploadResultDto {
  @ApiProperty({ description: '响应消息' })
  message: string;

  @ApiProperty({ description: '上传结果', type: UploadResponseDto })
  data: UploadResponseDto;
}

export class MultipleUploadResultDto {
  @ApiProperty({ description: '响应消息' })
  message: string;

  @ApiProperty({ description: '上传结果数组', type: [UploadResponseDto] })
  data: UploadResponseDto[];
}

