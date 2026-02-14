import {
  Controller,
  Post,
  Get,
  Delete,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  BadRequestException,
  Body,
  UseGuards,
  Query,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiConsumes,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { UploadService } from './upload.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BannedUserGuard } from '@/common';

@ApiTags('文件上传')
@Controller([ 'admin/upload', 'web/upload'])
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('single')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '上传单个文件（字段名：file）' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: '上传的文件（字段名必须是 file）',
        },
        folder: {
          type: 'string',
          description:
            '文件夹路径（后端白名单校验，允许根目录：uploads/images/documents/avatars/certificates；支持子目录如 certificates/cro）',
        },
        useSignedUrl: {
          type: 'boolean',
          description: '是否返回带签名的临时URL，默认true',
          default: true,
        },
        expires: {
          type: 'number',
          description: '签名URL过期时间（秒），默认7天（604800秒）',
          default: 604800,
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
      },
    }),
  )
  async uploadSingleFile(
    @UploadedFile() file: Express.Multer.File,
    @Body('folder') folder?: string,
    @Body('useSignedUrl') useSignedUrl?: string,
    @Body('expires') expires?: string,
  ) {
    if (!file) {
      throw new BadRequestException('请选择要上传的文件');
    }

    // 转换参数类型
    const shouldUseSignedUrl = useSignedUrl === 'false' ? false : true;
    const expiresSeconds = expires ? parseInt(expires, 10) : 7 * 24 * 3600;

    const result = await this.uploadService.uploadFile(
      file,
      folder || 'uploads',
      shouldUseSignedUrl,
      expiresSeconds,
    );

    return {
      message: '文件上传成功',
      ...result,
    };
  }

  @Post('image')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '上传图片（字段名：image 或 images）' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['image'],
      properties: {
        image: {
          type: 'string',
          format: 'binary',
          description: '上传的图片（字段名可以是 image 或 images）',
        },
        folder: {
          type: 'string',
          description:
            '文件夹路径（后端白名单校验，允许根目录：images/avatars/certificates/uploads 等；默认 images）',
        },
        useSignedUrl: {
          type: 'boolean',
          description: '是否返回带签名的临时URL，默认true',
          default: true,
        },
        expires: {
          type: 'number',
          description: '签名URL过期时间（秒），默认7天',
          default: 604800,
        },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('image', {
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB（图片统一限制）
      },
      fileFilter: (req, file, callback) => {
        // 验证图片类型
        const allowedMimeTypes = [
          'image/jpeg',
          'image/jpg',
          'image/png',
          'image/gif',
          'image/webp',
        ];
        if (allowedMimeTypes.includes(file.mimetype)) {
          callback(null, true);
        } else {
          callback(
            new BadRequestException(
              '只支持上传 JPEG、PNG、GIF、WebP 格式的图片',
            ),
            false,
          );
        }
      },
    }),
  )
  async uploadImage(
    @UploadedFile() image: Express.Multer.File,
    @Body('folder') folder?: string,
    @Body('useSignedUrl') useSignedUrl?: string,
    @Body('expires') expires?: string,
  ) {
    if (!image) {
      throw new BadRequestException('请选择要上传的图片');
    }

    const shouldUseSignedUrl = useSignedUrl === 'false' ? false : true;
    const expiresSeconds = expires ? parseInt(expires, 10) : 7 * 24 * 3600;

    const result = await this.uploadService.uploadFile(
      image,
      folder || 'images',
      shouldUseSignedUrl,
      expiresSeconds,
    );

    return {
      message: '图片上传成功',
      ...result,
    };
  }

  @Post('multiple')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '上传多个文件' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
        },
        folder: {
          type: 'string',
          description:
            '文件夹路径（后端白名单校验，允许根目录：uploads/images/documents/avatars/certificates；支持子目录）',
        },
        useSignedUrl: {
          type: 'boolean',
          description: '是否返回带签名的临时URL，默认true',
          default: true,
        },
        expires: {
          type: 'number',
          description: '签名URL过期时间（秒），默认7天',
          default: 604800,
        },
      },
    },
  })
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      limits: {
        fileSize: 5 * 1024 * 1024, // 每个文件5MB
      },
    }),
  )
  async uploadMultipleFiles(
    @UploadedFiles() files: Express.Multer.File[],
    @Body('folder') folder?: string,
    @Body('useSignedUrl') useSignedUrl?: string,
    @Body('expires') expires?: string,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('请选择要上传的文件');
    }

    const shouldUseSignedUrl = useSignedUrl === 'false' ? false : true;
    const expiresSeconds = expires ? parseInt(expires, 10) : 7 * 24 * 3600;

    const results = await this.uploadService.uploadFiles(
      files,
      folder || 'uploads',
      shouldUseSignedUrl,
      expiresSeconds,
    );

    return {
      message: `成功上传 ${results.length} 个文件`,
      ...results,
    };
  }

  @Delete('single')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '删除单个文件' })
  async deleteSingleFile(@Body('key') key: string) {
    if (!key) {
      throw new BadRequestException('请提供文件Key');
    }

    try {
      await this.uploadService.deleteFile(key);
      return {
        message: '文件删除成功',
      };
    } catch (error) {
      throw error;
    }
  }

  @Delete('multiple')
  @UseGuards(JwtAuthGuard, BannedUserGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '批量删除文件' })
  async deleteMultipleFiles(@Body('keys') keys: string[]) {
    if (!keys || keys.length === 0) {
      throw new BadRequestException('请提供文件Key列表');
    }

    try {
      await this.uploadService.deleteFiles(keys);
      return {
        message: `成功删除 ${keys.length} 个文件`,
      };
    } catch (error) {
      throw error;
    }
  }

  @Post('signed-url')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '获取文件的临时访问URL' })
  async getSignedUrl(
    @Body('key') key: string,
    @Query('expires') expires?: number,
  ) {
    if (!key) {
      throw new BadRequestException('请提供文件Key');
    }

    const url = await this.uploadService.getSignedUrl(key, expires || 3600);

    return {
      message: '获取临时URL成功',
      data: { url, expires: expires || 3600 },
    };
  }

  @Get('download-url')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: '获取文件下载URL（强制下载+自定义文件名）',
    description:
      '返回带 Content-Disposition: attachment 的签名URL，浏览器打开后直接下载并使用指定文件名（支持中文）。支持通过 key 或 url 定位文件。',
  })
  async getDownloadUrl(
    @Query('key') key?: string,
    @Query('url') fileUrl?: string,
    @Query('fileName') fileName?: string,
    @Query('expires') expires?: number,
  ) {
    // 从 url 参数中提取 key（兼容直接传 COS 完整URL的场景）
    let cosKey = key;
    if (!cosKey && fileUrl) {
      try {
        const parsed = new URL(fileUrl);
        // pathname 格式: /folder/uuid-filename.ext → 去掉开头的 /
        cosKey = decodeURIComponent(parsed.pathname).replace(/^\//, '');
      } catch {
        throw new BadRequestException('无效的文件URL');
      }
    }

    if (!cosKey) {
      throw new BadRequestException('请提供文件 key 或 url 参数');
    }

    // 如果没传 fileName，从 key 中提取
    const finalName =
      fileName || decodeURIComponent(cosKey.split('/').pop() || 'download');

    const downloadUrl = await this.uploadService.getDownloadUrl(
      cosKey,
      finalName,
      expires || 3600,
    );

    return {
      message: '获取下载URL成功',
      data: { url: downloadUrl, fileName: finalName },
    };
  }
}
